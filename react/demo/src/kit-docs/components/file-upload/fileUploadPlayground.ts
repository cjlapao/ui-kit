import { createElement } from "react";
import type { SurfaceTone, TrueColor } from "@cjlapao/ui-kit";
import type {
  PlaygroundCodeContext,
  PlaygroundConfig,
  PlaygroundDataSource,
  PlaygroundGroup,
} from "../../shared/playground/schema";
import { SurfaceToneSwatches } from "../../shared/SurfaceToneControl";
import { HueSwatches } from "../../shared/HueControl";
import {
  ACCEPT_OPTIONS,
  BROWSE_ICON_OPTIONS,
  BROWSE_VARIANT_OPTIONS,
  BROWSE_WEIGHT_OPTIONS,
  browseSettingsOf,
  explainRejections,
  explainSource,
  fileLiteral,
  filesOf,
  FILES_OPTIONS,
  isMultiple,
  labelsOf,
  LIMIT_OPTIONS,
} from "./fileUploadFixture";
import {
  COPY_PLACEHOLDER,
  CORNER_OPTIONS,
  DEFAULT_ERROR,
  PADDING_OPTIONS,
  SIZE_OPTIONS,
  VARIANT_OPTIONS,
} from "./fileUploadStage";

/**
 * File Upload’s controls.
 *
 * The uploader is a list, a drop zone and one action, so the controls are arranged
 * the way the component is read: what the list holds, what may be picked at all,
 * what the card and its drop zone look like, what the browse action wears when it
 * diverges from the card, how the thing is behaving, and which of its seven strings
 * the app has taken over. The list the card opens with is printed as the `File[]`
 * the stage really mounts — real byte counts, because the size column and every
 * rejection are measured against them.
 */

export const FILE_UPLOAD_GROUPS: PlaygroundGroup[] = [
  { id: "selection", title: "What the card is holding", defaultOpen: true },
  { id: "guardrails", title: "What may be picked", defaultOpen: true },
  { id: "layout", title: "The card and its drop zone" },
  { id: "browse", title: "The browse action" },
  { id: "states", title: "States" },
  { id: "copy", title: "Copy the app owns" },
  { id: "standard", title: "Standard" },
];

/** The list the card opens with, printed as the `File[]` the stage mounts. */
const filesSource: PlaygroundDataSource = {
  id: "files",
  constName: "ATTACHMENTS",
  prop: "defaultValue",
  label: "The list the card opens with",
  note: "stand-in files with real byte counts — the KB line and every ceiling read these",
  value: (state) => filesOf(state),
  emit: "source",
  source: (state) => `[${filesOf(state).map(fileLiteral).join(", ")}]`,
  when: (state) => filesOf(state).length > 0,
};

/** The app’s own words for a turned-away file, hoisted so the card stays readable. */
const rejectionSource: PlaygroundDataSource = {
  id: "explain",
  constName: "explain",
  prop: null,
  label: "How this form explains a file it turned away",
  note: "the kit’s three codes, said in the app’s own sentences — the stage mounts this same function",
  value: () => explainRejections,
  emit: "source",
  source: () => explainSource(),
  when: (state) => state.rejectionCopy === true,
};

/** `name: "value"` entries for the object attributes, in the order the reader set them. */
const entries = (
  h: PlaygroundCodeContext["h"],
  values: Record<string, string | number | boolean | undefined>,
): string[] =>
  Object.entries(values)
    .filter(([, value]) => value !== undefined && value !== "")
    .map(([key, value]) => `${key}: ${h.lit(value as string | number | boolean)}`);

export const fileUploadConfig: PlaygroundConfig = {
  groups: FILE_UPLOAD_GROUPS,
  data: [filesSource, rejectionSource],
  fields: [
    // ── What the list holds. ────────────────────────────────────────────────
    {
      id: "files",
      label: "files — the list the card opens with",
      group: "selection",
      kind: "choice",
      prop: null,
      default: "batch",
      options: FILES_OPTIONS,
      emit: () => null,
    },
    {
      id: "multiple",
      label: "multiple — a batch appends, a single pick replaces",
      group: "selection",
      kind: "toggle",
      prop: "multiple",
      default: false,
    },
    {
      id: "maxFiles",
      label: "maxFiles — how many a batch may hold",
      group: "selection",
      kind: "number",
      prop: "maxFiles",
      default: 20,
      min: 0,
      max: 20,
      step: 1,
      when: isMultiple,
    },
    {
      id: "accept",
      label: "accept — which files are allowed in at all",
      group: "guardrails",
      kind: "choice",
      prop: "accept",
      default: "",
      options: ACCEPT_OPTIONS,
    },
    {
      id: "maxSize",
      label: "maxSize — the ceiling one file may have",
      group: "guardrails",
      kind: "choice",
      prop: "maxSize",
      default: "0",
      options: LIMIT_OPTIONS,
      valueType: "number",
    },

    // ── The card and its drop zone. ─────────────────────────────────────────
    {
      id: "compact",
      label: "compact — glyph, prompt and action in one row",
      group: "layout",
      kind: "toggle",
      prop: "compact",
      default: false,
    },
    {
      id: "embedded",
      label: "embedded — no Panel of its own",
      group: "layout",
      kind: "toggle",
      prop: "embedded",
      default: false,
    },
    {
      id: "preview",
      label: "preview — draw an image where one can be drawn",
      group: "layout",
      kind: "toggle",
      prop: "preview",
      default: true,
    },
    {
      id: "size",
      label: "size — the rung the drop zone, rows and action all follow",
      group: "layout",
      kind: "choice",
      prop: "size",
      default: "md",
      options: SIZE_OPTIONS,
    },
    {
      id: "variant",
      label: "variant — how the card is drawn",
      group: "layout",
      kind: "choice",
      prop: "variant",
      default: "",
      options: VARIANT_OPTIONS,
    },
    {
      id: "tone",
      label: "tone — the card, its accent and the action’s colour",
      group: "layout",
      kind: "custom",
      prop: "tone",
      default: "none",
      render: ({ state, set }) =>
        createElement(SurfaceToneSwatches, {
          value: (String(state.tone ?? "none") || "none") as SurfaceTone,
          onSelect: (next: SurfaceTone) => set("tone", next ?? "none"),
        }),
      emit: (value) => {
        const tone = String(value ?? "none").trim();
        return tone === "" || tone === "none" ? null : `tone="${tone}"`;
      },
    },
    {
      id: "padding",
      label: "padding — otherwise the card keeps its sm",
      group: "layout",
      kind: "choice",
      prop: "padding",
      default: "",
      options: PADDING_OPTIONS,
    },
    {
      id: "corner",
      label: "corner — the drop zone follows this too",
      group: "layout",
      kind: "choice",
      prop: "corner",
      default: "",
      options: CORNER_OPTIONS,
    },
    {
      id: "raisedSurface",
      label: "raisedSurface — the card on a background of its own tint",
      group: "layout",
      kind: "toggle",
      prop: "raisedSurface",
      default: false,
    },

    // ── The browse action, which may diverge from the card. ─────────────────
    // One attribute, five levers: the action’s wear prints as a single
    // `browseButton={{ … }}` from the first of them, so the reader can set any
    // subset and still get one object.
    {
      id: "browseVariant",
      label: "browseButton.variant — the action’s own wear",
      group: "browse",
      kind: "choice",
      prop: null,
      default: "",
      options: BROWSE_VARIANT_OPTIONS,
      alwaysEmit: true,
      emit: (_value, state, h) => {
        const settings = browseSettingsOf(state);
        if (!settings) return null;
        return `browseButton={${h.object(
          entries(h, {
            variant: settings.variant as string | undefined,
            color: settings.color as string | undefined,
            weight: settings.weight as string | undefined,
            fullWidth: settings.fullWidth,
            leadingIcon: settings.leadingIcon as string | undefined,
          }),
        )}}`;
      },
    },
    {
      id: "browseWeight",
      label: "browseButton.weight — the weight of its text",
      group: "browse",
      kind: "choice",
      prop: null,
      default: "",
      options: BROWSE_WEIGHT_OPTIONS,
      emit: () => null,
    },
    {
      id: "browseColor",
      label: "browseButton.color — omit it and the action follows the card",
      group: "browse",
      kind: "custom",
      prop: null,
      default: "",
      render: ({ state, set }) =>
        createElement(HueSwatches, {
          value: (String(state.browseColor ?? "") || undefined) as TrueColor | undefined,
          onSelect: (next?: TrueColor) => set("browseColor", next ?? ""),
          autoLabel: "Follow the card’s tone",
        }),
      emit: () => null,
    },
    {
      id: "browseFullWidth",
      label: "browseButton.fullWidth — the action takes the row",
      group: "browse",
      kind: "toggle",
      prop: null,
      default: false,
      emit: () => null,
    },
    {
      id: "browseIcon",
      label: "browseButton.leadingIcon — a glyph before the words",
      group: "browse",
      kind: "choice",
      prop: null,
      default: "",
      options: BROWSE_ICON_OPTIONS,
      emit: () => null,
    },

    // ── How the uploader is behaving. ───────────────────────────────────────
    {
      id: "disabled",
      label: "disabled",
      group: "states",
      kind: "toggle",
      prop: "disabled",
      default: false,
    },
    {
      id: "loading",
      label: "loading — the same lock, and the prompt says it is busy",
      group: "states",
      kind: "toggle",
      prop: "loading",
      default: false,
    },
    {
      id: "error",
      label: "error — what the card reports below the list",
      group: "states",
      kind: "text",
      prop: "error",
      default: "",
      placeholder: DEFAULT_ERROR,
    },
    {
      id: "rejectionCopy",
      label: "rejectionMessage — turn files away in the app’s own sentences",
      group: "states",
      kind: "toggle",
      prop: null,
      default: false,
      emit: (value) => (value === true ? "rejectionMessage={explain}" : null),
    },

    // ── The copy the app owns. ──────────────────────────────────────────────
    // Seven strings, one attribute: the first field that holds anything prints
    // the whole `labels={{ … }}` the card merges over its own English.
    {
      id: "copyTitle",
      label: "labels.title — the prompt above the action",
      group: "copy",
      kind: "text",
      prop: null,
      default: "",
      placeholder: "Drop files here",
      alwaysEmit: true,
      emit: (_value, state, h) => {
        const labels = labelsOf(state);
        return labels ? `labels={${h.object(entries(h, labels))}}` : null;
      },
    },
    {
      id: "copyDescription",
      label: "labels.description — the line under the prompt",
      group: "copy",
      kind: "text",
      prop: null,
      default: "",
      placeholder: COPY_PLACEHOLDER,
      emit: () => null,
    },
    {
      id: "copyBrowse",
      label: "labels.browse — the action’s own words",
      group: "copy",
      kind: "text",
      prop: null,
      default: "",
      placeholder: COPY_PLACEHOLDER,
      emit: () => null,
    },
    {
      id: "copyRemove",
      label: "labels.remove — the first word of each remove name",
      group: "copy",
      kind: "text",
      prop: null,
      default: "",
      placeholder: COPY_PLACEHOLDER,
      emit: () => null,
    },
    {
      id: "copyLoading",
      label: "labels.loading — what the prompt says while busy",
      group: "copy",
      kind: "text",
      prop: null,
      default: "",
      placeholder: COPY_PLACEHOLDER,
      emit: () => null,
    },
    {
      id: "copyEmpty",
      label: "labels.empty — the caption when nothing is picked",
      group: "copy",
      kind: "text",
      prop: null,
      default: "",
      placeholder: COPY_PLACEHOLDER,
      emit: () => null,
    },
    {
      id: "copySelected",
      label: "labels.selectedFiles — the list’s accessible name",
      group: "copy",
      kind: "text",
      prop: null,
      default: "",
      placeholder: COPY_PLACEHOLDER,
      emit: () => null,
    },

    // ── Standard. ───────────────────────────────────────────────────────────
    {
      id: "ariaLabel",
      label: "aria-label — the drop zone’s name, when the prompt is not it",
      group: "standard",
      kind: "text",
      prop: "aria-label",
      default: "",
      placeholder: "Attach the plans for this job",
    },
    {
      id: "className",
      label: "className — added to the card",
      group: "standard",
      kind: "text",
      prop: "className",
      default: "",
    },
  ],
};

/**
 * The snippet is the uncontrolled form, which is what the component is for: the
 * app seeds the list, the uploader keeps what it is handed, and the app answers the
 * files it is handed back. `maxSize`, `accept` and the count all print as the
 * reader left them, because a guardrail the snippet does not show is a guardrail the
 * reader cannot copy.
 */
export const fileUploadCode = ({ state, h }: PlaygroundCodeContext): string => {
  const lines: string[] = [
    'import { FileUpload, type FileRejection } from "@cjlapao/ui-kit";',
    'import { useState } from "react";',
  ];

  if (filesSource.when?.(state)) lines.push("", h.decl("files"));
  if (rejectionSource.when?.(state)) lines.push("", h.decl("explain"));

  const attributes = h.props();

  const tag = h.element(
    "FileUpload",
    [
      ...attributes,
      "onChange={(files) => setFiles(files)}",
      "onReject={(rejections) => setRejections(rejections)}",
    ],
    0,
  );

  const body = [
    "export default function Demo() {",
    "  const [files, setFiles] = useState<File[]>([]);",
    "  const [rejections, setRejections] = useState<FileRejection[]>([]);",
    "",
    "  return (",
    h.indent(tag, 2),
    "  );",
    "}",
  ].join("\n");

  return `${lines.join("\n")}\n\n${body}\n`;
};
