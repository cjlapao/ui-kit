import { createElement } from "react";
import { CustomIcon } from "@cjlapao/ui-kit";
import type { TagPickerItem } from "@cjlapao/ui-kit";
import type { PlaygroundState } from "../../shared/playground/schema";

/**
 * Everything the Tag Picker stage, its playground and its tests need to agree on,
 * in one place.
 *
 * The stage does not paint props and captions: it paints *what the component did*,
 * read back out of the DOM after commit, in the reader's language. The four
 * sentences it writes are shared constants so the preview test can assert the exact
 * words instead of re-deriving them from a selector — a selector that happens to
 * still match after a regression would otherwise bless the regression.
 */

export const STAGE_CLASS = "kit-docs-tag-picker-stage";

/** The popup is portalled onto `document.body`, so it is never inside the stage. */
export const POPUP_SELECTOR = '[data-slot="tagpicker-popup"]';

/** The field body. A plain `<div>`: see the Screen reader topic for why. */
export const TRIGGER_SELECTOR = `.${STAGE_CLASS} div[class*="cursor-"]`;

/** The one keyboard-reachable control on the field. */
export const CHEVRON_SELECTOR = `.${STAGE_CLASS} button[aria-haspopup="listbox"]`;

export const TRIGGER_REPORT = "trigger";
export const PILLS_REPORT = "pills";
export const LIST_REPORT = "list";
export const SEARCH_REPORT = "search";

/**
 * Six deploy targets. The words are searchable by two routes — the label and the
 * tag label — so the search report can prove which one the component read.
 */
const NAMES: { id: string; label: string; tag?: string }[] = [
  { id: "prod", label: "prod", tag: "protected" },
  { id: "staging", label: "staging" },
  { id: "preview", label: "preview" },
  { id: "gpu-a100", label: "gpu-a100", tag: "expensive" },
  { id: "docker", label: "docker", tag: "container" },
  { id: "beta", label: "beta" },
];

export const IDS = NAMES.map((row) => row.id);

/** A word that lives only in a tag label, never in an item label. */
export const TAG_WORD = "container";

/** A word that matches nothing, so the create row is the only answer. */
export const NEW_WORD = "canary";

export const SHAPES = ["plain", "tagged", "icons", "rich", "empty"] as const;
export type TagPickerShape = (typeof SHAPES)[number];

export const SHAPE_LABELS: Record<TagPickerShape, string> = {
  plain: "Just a label per row",
  tagged: "A trailing pill on some rows",
  icons: "A leading icon per row",
  rich: "Icons and pills together",
  empty: "No options at all",
};

export const DEFAULT_SHAPE: TagPickerShape = "tagged";
export const DEFAULT_SELECTION = "prod";
export const DEFAULT_PICKED = 2;
export const NONE = "none";

// ── Readers ───────────────────────────────────────────────────────────────────
// Raw on purpose: an emptied control means the prop is absent from the DOM and
// from the generated code, which is the only way the preview test can prove the
// kit — and not the page — is what paints the placeholder.

const text = (state: PlaygroundState, id: string) => {
  const raw = state[id];
  return typeof raw === "string" && raw.length > 0 ? raw : undefined;
};
const flag = (state: PlaygroundState, id: string, fallback: boolean) => {
  const raw = state[id];
  return typeof raw === "boolean" ? raw : fallback;
};
const count = (state: PlaygroundState, id: string, fallback: number) => {
  const raw = Number(state[id]);
  return Number.isFinite(raw) ? raw : fallback;
};

export const shapeOf = (state: PlaygroundState): TagPickerShape =>
  (String(state.shape ?? DEFAULT_SHAPE) as TagPickerShape) ?? DEFAULT_SHAPE;

export const multiOf = (state: PlaygroundState) => flag(state, "multi", true);
export const allowCreateOf = (state: PlaygroundState) =>
  flag(state, "allowCreate", false);
/** Handing persistence over is only meaningful once there is a Create row to hand over. */
export const keepNewOf = (state: PlaygroundState) =>
  allowCreateOf(state) && flag(state, "keepNew", false);
export const normalizeOf = (state: PlaygroundState) =>
  flag(state, "normalize", false);
export const highlightNewOf = (state: PlaygroundState) =>
  flag(state, "highlightNew", true);
export const readOnlyOf = (state: PlaygroundState) =>
  flag(state, "readOnly", false);
export const loadingOf = (state: PlaygroundState) =>
  flag(state, "loading", false);
export const disabledOf = (state: PlaygroundState) =>
  flag(state, "disabled", false);
export const raisedSurfaceOf = (state: PlaygroundState) =>
  flag(state, "raisedSurface", false);

export const pickedCountOf = (state: PlaygroundState) =>
  Math.max(0, Math.min(IDS.length, count(state, "pickedCount", DEFAULT_PICKED)));
export const selectionOf = (state: PlaygroundState) =>
  String(state.selection ?? DEFAULT_SELECTION);
/** The pill control's own default — which means *no opinion*, not three. */
const DEFAULT_PILLS = 3;

/** The pills a rung paints when the caller has no opinion of its own. Mirrors
 *  `pickerFormat.ts`; the kit keeps the table private, the page quotes it. */
const RUNG_PILL_CAP: Record<string, number> = { desktop: 3, tablet: 2, mobile: 1 };

export const formatOf = (state: PlaygroundState) =>
  String(state.format ?? "desktop");

/**
 * What the reader holds for `tagLimit`, or nothing when the control is simply
 * sitting at its default on a rung that has a cap of its own. A number typed
 * by hand — or the desktop rung, where both answers are 3 — still passes.
 */
export const tagLimitOf = (state: PlaygroundState): number | undefined => {
  const value = count(state, "tagLimit", DEFAULT_PILLS);
  if (value === DEFAULT_PILLS && formatOf(state) !== "desktop") return undefined;
  return Math.max(0, Math.min(IDS.length, value));
};

/** The pills actually painted: the caller's number first, then the rung's. */
export const tagCapOf = (state: PlaygroundState): number =>
  tagLimitOf(state) ?? RUNG_PILL_CAP[formatOf(state)] ?? DEFAULT_PILLS;

export const variantOf = (state: PlaygroundState) =>
  (String(state.variant ?? "flat") as string) ?? "flat";
export const sizeOf = (state: PlaygroundState) =>
  (String(state.size ?? "md") as string) ?? "md";
export const panelVariantOf = (state: PlaygroundState) =>
  (String(state.panelVariant ?? "auto") as string) ?? "auto";
export const panelCornerOf = (state: PlaygroundState) =>
  (String(state.panelCorner ?? "auto") as string) ?? "auto";
export const glowIntensityOf = (state: PlaygroundState) =>
  (String(state.glowIntensity ?? "subtle") as string) ?? "subtle";
export const validationOf = (state: PlaygroundState) =>
  (String(state.validationStatus ?? "none") as string) ?? "none";
export const classOf = (state: PlaygroundState) => text(state, "className");

export const toneOf = (state: PlaygroundState) => text(state, "tone");
export const fillToneOf = (state: PlaygroundState) => text(state, "inputFillTone");
export const itemColorOf = (state: PlaygroundState) => text(state, "itemColor");
export const optionSelectedToneOf = (state: PlaygroundState) =>
  text(state, "optionSelectedTone");
export const optionHoverToneOf = (state: PlaygroundState) =>
  text(state, "optionHoverTone");

export const placeholderOf = (state: PlaygroundState) =>
  text(state, "placeholder");
export const searchPlaceholderOf = (state: PlaygroundState) =>
  text(state, "searchPlaceholder");
export const emptyMessageOf = (state: PlaygroundState) =>
  text(state, "emptyMessage");
export const loadingMessageOf = (state: PlaygroundState) =>
  text(state, "loadingMessage");

/** The ids the playground seeds into `value`. Single-select holds at most one. */
export const valueOf = (state: PlaygroundState): string[] => {
  if (!multiOf(state)) {
    const one = selectionOf(state);
    return one === NONE ? [] : [one];
  }
  return IDS.slice(0, pickedCountOf(state));
};

/** One row, built for the shape the control chose. */
export function itemsOf(state: PlaygroundState): TagPickerItem[] {
  const shape = shapeOf(state);
  if (shape === "empty") return [];
  const wantTags = shape === "tagged" || shape === "rich";
  const wantIcon = shape === "icons" || shape === "rich";
  return NAMES.map((row) => {
    const item: TagPickerItem = { id: row.id, label: row.label };
    if (wantTags && row.tag) item.tags = [{ label: row.tag }];
    if (wantIcon)
      item.icon = createElement(CustomIcon, { icon: "Server", size: "sm" });
    return item;
  });
}

/** The literal the generated code prints for `items`, per shape. */
export function itemsLiteral(state: PlaygroundState): string {
  const shape = shapeOf(state);
  if (shape === "empty") return "[\n];";
  const wantTags = shape === "tagged" || shape === "rich";
  const wantIcon = shape === "icons" || shape === "rich";
  const rows = NAMES.map((row) => {
    const parts = [`id: ${JSON.stringify(row.id)}`, `label: ${JSON.stringify(row.label)}`];
    if (wantTags && row.tag) parts.push(`tags: [{ label: ${JSON.stringify(row.tag)} }]`);
    if (wantIcon) parts.push(`icon: <CustomIcon icon="Server" size="sm" />`);
    return `  { ${parts.join(", ")} },`;
  });
  return `[\n${rows.join("\n")}\n];`;
}

// ── The stage's sentences ─────────────────────────────────────────────────────

export const OPEN_HINT =
  "Open the popup with the chevron button on the right of the field, or press ArrowDown while it has focus.";

/**
 * What the caption says about the pills. Config-driven facts only — the reports
 * carry what is actually painted.
 */
export function tagPickerCaption(state: PlaygroundState): string[] {
  const multi = multiOf(state);
  const limit = tagCapOf(state);
  const picked = valueOf(state).length;
  const lines: string[] = [];
  if (loadingOf(state)) {
    lines.push(
      `The field is reading — a spinner and the loading sentence have taken the place of every pill, and the chevron carries aria-busy.`,
    );
  } else if (picked === 0) {
    lines.push(
      `Nothing is in value yet, so the field shows one grey placeholder word and no pill at all.`,
    );
  } else if (!multi) {
    lines.push(
      `multi is off, so the field keeps a single value in an array: one pill, and no remove button on it — the only way to change it is the list.`,
    );
  } else if (limit === 0) {
    lines.push(
      `tagLimit is 0, which the component reads as "no limit": all ${picked} pills are painted and there is no +N to click.`,
    );
  } else if (picked > limit) {
    lines.push(
      `value holds ${picked} ids but ${
        tagLimitOf(state) === undefined
          ? `the ${formatOf(state)} rung caps the row at ${limit}`
          : `tagLimit is ${limit}`
      }, so the field paints ${limit} pills and hides the rest behind a neutral +${picked - limit} button that expands in place.`,
    );
  } else {
    lines.push(
      `value holds ${picked} ids, painted as ${picked} soft pills, each with its own remove button.`,
    );
  }
  if (readOnlyOf(state)) {
    lines.push(
      `readOnly is on: every remove button is gone, the rows ignore clicks, and the whole field has lost its pointer cursor.`,
    );
  }
  if (multi && highlightNewOf(state)) {
    lines.push(
      `Anything added after the field mounted wears emerald rather than the field's own hue — the kit remembers which pills the reader just made.`,
    );
  }
  const format = formatOf(state);
  lines.push(
    format === "mobile"
      ? `On the mobile rung the popup has left the field behind: a sheet pinned to the bottom edge and capped at 72% of the viewport, with a grabber above the header, rows a thumb can hit, a search box big enough that the browser will not zoom, and one pill on the field before the counter.`
      : format === "tablet"
        ? `On the tablet rung the card keeps its anchor and every row — what changed is the dressing a thumb needs: a tighter search row and two pills before the counter.`
        : `On the desktop rung nothing has moved: the card hangs from the field exactly where it always did.`,
  );
  return lines;
}
