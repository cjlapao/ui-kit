import type { FileRejection, FileUploadButtonSettings } from "@cjlapao/ui-kit";
import type {
  PlaygroundOption,
  PlaygroundState,
} from "../../shared/playground/schema";

/**
 * The material the File Upload specimen is built from.
 *
 * A `File` cannot be conjured by a control — only by a picker or a drop — so the
 * playground holds a handful of stand-ins and lets the reader pick which list the
 * card opens with. The sizes are the real thing: `new File([new ArrayBuffer(n)], …)`
 * gives a `File` whose `size` is `n`, which is what the row’s “240 KB” and every
 * `maxSize` rejection are measured against, so nothing here is a caption pretending
 * to be a number.
 *
 * The kit’s own English lives in FileUpload.tsx:17-20 and fileSelection.ts:23-25,
 * never here.
 */

const KB = 1024;

/** A stand-in with a real byte count, so the size column and the ceilings agree. */
const standIn = (name: string, type: string, bytes: number): File =>
  new File([new ArrayBuffer(bytes)], name, { type });

/** 240 KB — inside every ceiling the playground offers. */
export const COVER_IMAGE = standIn("cover.png", "image/png", 240 * KB);
/** 3 KB — and the only specimen whose preview goes through `sanitizeSvg`. */
export const MARK_SVG = standIn("mark.svg", "image/svg+xml", 3 * KB);
/** 1,240 KB — a megabyte and a bit, still a “1240 KB” line in the kit. */
export const SPEC_PDF = standIn("spec.pdf", "application/pdf", 1240 * KB);
/** 812 B — text, so never a preview, always the file glyph. */
export const NOTES_TEXT = standIn("release-notes.txt", "text/plain", 812);
/** 9 MB — over the 5 MB ceiling, which is how a `size` rejection is provoked. */
export const CLIP_VIDEO = standIn("launch-clip.mp4", "video/mp4", 9 * 1024 * KB);

/** The lists a specimen may open with. Keys are what the `files` field holds. */
export const FILE_SPECIMENS: Record<string, File[]> = {
  none: [],
  image: [COVER_IMAGE],
  batch: [COVER_IMAGE, SPEC_PDF, NOTES_TEXT],
  mark: [MARK_SVG, NOTES_TEXT],
};

export const FILES_OPTIONS: PlaygroundOption[] = [
  { value: "none", label: "Nothing picked yet" },
  { value: "image", label: "One image" },
  { value: "batch", label: "Three attachments" },
  { value: "mark", label: "A mark and a note" },
];

export const ACCEPT_OPTIONS: PlaygroundOption[] = [
  { value: "", label: "Any file" },
  { value: "image/*", label: "Images only" },
  { value: "application/pdf", label: "A PDF" },
  { value: ".csv", label: "A .csv by extension" },
];

/** The ceiling per file; `0` is the state’s word for “not passed”, which is unlimited. */
export const LIMIT_OPTIONS: PlaygroundOption[] = [
  { value: "0", label: "No ceiling" },
  { value: String(256 * KB), label: "256 KB" },
  { value: String(5 * 1024 * KB), label: "5 MB" },
];

export const BROWSE_VARIANT_OPTIONS: PlaygroundOption[] = [
  { value: "", label: "Follow the card — soft" },
  { value: "solid", label: "Solid" },
  { value: "outline", label: "Outline" },
  { value: "ghost", label: "Ghost" },
];

export const BROWSE_WEIGHT_OPTIONS: PlaygroundOption[] = [
  { value: "", label: "Follow the card — normal" },
  { value: "medium", label: "Medium" },
  { value: "semibold", label: "Semibold" },
];

export const BROWSE_ICON_OPTIONS: PlaygroundOption[] = [
  { value: "", label: "No icon" },
  { value: "Attached", label: "Attached" },
  { value: "Attachment", label: "Attachment" },
  { value: "ArchiveUp", label: "ArchiveUp" },
];

/** The seven strings the app may take over; the kit’s English is the fallback. */
export const COPY_FIELDS = [
  { id: "copyTitle", key: "title", label: "title — the prompt above the browse action" },
  { id: "copyDescription", key: "description", label: "description — the line under it" },
  { id: "copyBrowse", key: "browse", label: "browse — the action’s own words" },
  { id: "copyRemove", key: "remove", label: "remove — the first word of each remove name" },
  { id: "copyLoading", key: "loading", label: "loading — what the prompt says while busy" },
  { id: "copyEmpty", key: "empty", label: "empty — the caption when nothing is picked" },
  { id: "copySelected", key: "selectedFiles", label: "selectedFiles — the list’s accessible name" },
] as const;

const text = (state: PlaygroundState, id: string): string => {
  const value = state[id];
  return typeof value === "string" ? value.trim() : "";
};

export const filesOf = (state: PlaygroundState): File[] =>
  FILE_SPECIMENS[String(state.files ?? "none")] ?? [];

/** `0` means unlimited, which is the prop being absent (:46). */
export const maxSizeOf = (state: PlaygroundState): number | undefined => {
  const bytes = Number(state.maxSize ?? 0);
  return bytes > 0 ? bytes : undefined;
};

export const acceptOf = (state: PlaygroundState): string | undefined =>
  text(state, "accept") || undefined;

export const isMultiple = (state: PlaygroundState): boolean =>
  state.multiple === true;

/** The ceiling on the count, as the component reads it (:79). */
export const capacityOf = (state: PlaygroundState): number =>
  isMultiple(state) ? Math.max(0, Math.floor(Number(state.maxFiles ?? 20))) : 1;

export const isLocked = (state: PlaygroundState): boolean =>
  state.disabled === true || state.loading === true;

/** The browse action’s overrides, or `undefined` when the reader changed nothing. */
export const browseSettingsOf = (
  state: PlaygroundState,
): FileUploadButtonSettings | undefined => {
  const settings: FileUploadButtonSettings = {};
  const variant = text(state, "browseVariant");
  const weight = text(state, "browseWeight");
  const color = text(state, "browseColor");
  const leadingIcon = text(state, "browseIcon");
  if (variant) settings.variant = variant as FileUploadButtonSettings["variant"];
  if (weight) settings.weight = weight as FileUploadButtonSettings["weight"];
  if (color) settings.color = color as FileUploadButtonSettings["color"];
  if (leadingIcon)
    settings.leadingIcon = leadingIcon as FileUploadButtonSettings["leadingIcon"];
  if (state.browseFullWidth === true) settings.fullWidth = true;
  return Object.keys(settings).length ? settings : undefined;
};

/** Which of the seven strings the app has taken over, as the prop wants them. */
export const labelsOf = (
  state: PlaygroundState,
): Record<string, string> | undefined => {
  const labels: Record<string, string> = {};
  for (const field of COPY_FIELDS) {
    const value = text(state, field.id);
    if (value) labels[field.key] = value;
  }
  return Object.keys(labels).length ? labels : undefined;
};

export const hasLabels = (state: PlaygroundState): boolean =>
  labelsOf(state) !== undefined;

export const isRejectedCopy = (state: PlaygroundState): boolean =>
  state.rejectionCopy === true;

/**
 * The app’s own words for each code the kit reports (fileSelection.ts:23-25). One
 * table, because the function the stage mounts and the function the Code view
 * prints are the same function — the snippet is generated from these strings, so
 * the two cannot drift.
 */
export const REJECTION_SENTENCES: Record<FileRejection["code"], string> = {
  size: "this form does not take files that large.",
  type: "that format is not welcome here.",
  count: "the form is already full.",
};

export const explainRejections = (rejection: FileRejection): string =>
  `${rejection.file.name}: ${REJECTION_SENTENCES[rejection.code]}`;

/** `explainRejections` as the reader would write it, generated from the same table. */
export const explainSource = (): string =>
  [
    "(rejection: FileRejection) =>",
    "  `${rejection.file.name}: ${",
    '    rejection.code === "size"',
    `      ? ${JSON.stringify(REJECTION_SENTENCES.size)}`,
    '      : rejection.code === "type"',
    `        ? ${JSON.stringify(REJECTION_SENTENCES.type)}`,
    `        : ${JSON.stringify(REJECTION_SENTENCES.count)}`,
    "  }`",
  ].join("\n");

/** What the readout says about what the card handed back. */
export const describeFiles = (files: File[]): string =>
  files.length === 0
    ? "an empty File[] — nothing is picked"
    : files
        .map((file) => `${file.name} (${Math.ceil(file.size / 1024)} KB)`)
        .join(", ");

export const describeRejections = (rejections: FileRejection[]): string =>
  rejections.length === 0
    ? "nothing was turned away"
    : rejections
        .map((rejection) => `${rejection.file.name} — ${rejection.code}`)
        .join(", ");

/** The card is a new card whenever the specimen changes, so the tally starts again. */
export const resetKeyOf = (state: PlaygroundState): string =>
  [
    state.files ?? "none",
    state.multiple === true ? "multi" : "single",
    state.maxFiles ?? 20,
    state.maxSize ?? 0,
    state.accept ?? "",
    state.preview === false ? "nopreview" : "preview",
    state.compact === true ? "compact" : "roomy",
    state.embedded === true ? "embedded" : "panel",
    state.size ?? "md",
  ].join("|");

/** Print a `File` the way a reader would have to write it. */
export const fileLiteral = (file: File): string =>
  `new File([new ArrayBuffer(${file.size})], ${JSON.stringify(file.name)}, { type: ${JSON.stringify(file.type)} })`;
