import { createElement } from "react";
import { CustomIcon, type PickerItem } from "@cjlapao/ui-kit";
import type { PlaygroundState } from "../../shared/playground/schema";

/**
 * The one description of the Picker stage, shared by the stage, the Code view and
 * the tests — so a claim can never be written twice, once for the reader and once
 * for the test that asserts it.
 *
 * Everything the reports say is read out of the DOM after the commit: what the
 * trigger button announces, which rows the popup is holding, which of them carry
 * `aria-selected`, where `aria-activedescendant` points and what the search box is
 * actually showing as its placeholder. The popup is a portal on `document.body`, so
 * it is deliberately *not* under the stage element, and the reports say so.
 */

export const STAGE_CLASS = "kit-docs-picker-stage";

/** The popup's own marker, set by the component on its portal root. */
export const POPUP_SELECTOR = '[data-slot="picker-popup"]';

export const TRIGGER_REPORT = "trigger";
export const LIST_REPORT = "list";
export const SEARCH_REPORT = "search";
export const WORDS_REPORT = "words";

// ── The data ─────────────────────────────────────────────────────────────────

/** The six workspaces the stage offers, in the order the list shows them. */
export const ROWS = [
  {
    id: "api-gateway",
    title: "@api-gateway",
    path: "~/work/services/api-gateway",
    detail: "Edge routing, rate limits, the first hop.",
    group: "Running",
    icon: "Server",
    stable: true,
  },
  {
    id: "auth-service",
    title: "@auth-service",
    path: "~/work/services/auth-api",
    detail: "Tokens, sessions, the refresh dance.",
    group: "Running",
    icon: "Key",
    stable: true,
  },
  {
    id: "billing-worker",
    title: "@billing-worker",
    path: "~/work/jobs/billing",
    detail: "Nightly invoices, retried until they land.",
    group: "Queued",
    icon: "Cog",
    stable: false,
  },
  {
    id: "docs-site",
    title: "@docs-site",
    path: "~/work/docs",
    detail: "The build that produces this page.",
    group: "Queued",
    icon: "Book",
    stable: true,
  },
  {
    id: "search-index",
    title: "@search-index",
    path: "~/work/services/search",
    detail: "Reindexes on every push.",
    group: "Archived",
    icon: "Search",
    stable: false,
  },
  {
    id: "web-frontend",
    title: "@web-frontend",
    path: "~/work/apps/web",
    detail: "The dashboard the team lives in.",
    group: "Archived",
    icon: "Globe",
    stable: false,
  },
] as const;

export const IDS: string[] = ROWS.map((row) => row.id);

/** The slice `defaultFilter` cuts, and the word the toggle shows for it. */
export const FILTER_LABEL = "Stable";

/** The three shapes that carry a second line, and therefore a group header. */
const GROUPED_SHAPES = ["grouped", "rich", "custom"];

export const SHAPES = ["plain", "detailed", "grouped", "rich", "custom", "empty"];

export const SHAPE_LABELS: Record<string, string> = {
  plain: "Six titles, nothing else",
  detailed: "Titles with a path and a line of description",
  grouped: "The same rows under headers",
  rich: "Icons and branch tags as well",
  custom: "A JSX body each row, named by textValue",
  empty: "No items handed over at all",
};

export const DEFAULT_SHAPE = "plain";
export const DEFAULT_SELECTION = "api-gateway";
export const DEFAULT_PICKED = 3;

// ── Raw readers ──────────────────────────────────────────────────────────────
// Every one of these reports what the state holds, nothing else: an emptied text
// box stays empty rather than quietly re-defaulting, so the DOM and the Code view
// can never disagree about what the caller passed.

const text = (state: PlaygroundState, id: string): string => {
  const value = state[id];
  return typeof value === "string" ? value : "";
};

const flag = (state: PlaygroundState, id: string): boolean => state[id] === true;

const number = (state: PlaygroundState, id: string): number => {
  const value = Number(state[id]);
  return Number.isFinite(value) ? value : 0;
};

export const shapeOf = (state: PlaygroundState): string =>
  text(state, "shape") || DEFAULT_SHAPE;

export const multiOf = (state: PlaygroundState): boolean => flag(state, "multi");

export const selectionOf = (state: PlaygroundState): string =>
  text(state, "selection") || "none";

/** In multi mode the stage picks the first N rows, which is what the count says. */
export const pickedIdsOf = (state: PlaygroundState): string[] => {
  const wanted = Math.max(0, Math.min(IDS.length, number(state, "pickedCount")));
  return IDS.slice(0, wanted);
};

export const hasGroups = (state: PlaygroundState): boolean =>
  GROUPED_SHAPES.includes(shapeOf(state));

/** `maxPillsShown` only means anything while the trigger is holding chips. */
/** The pill control's own default — which means *no opinion*, not three. */
const DEFAULT_PILLS = 3;

/**
 * The chip count the reader asked for, or nothing when the control is simply
 * sitting at its default: silence is what lets the rung hand a phone one chip
 * and a tablet two. A number typed by hand always wins.
 */
export const maxPillsShownOf = (state: PlaygroundState): number | undefined => {
  if (!multiOf(state)) return undefined;
  const value = number(state, "maxPillsShown");
  return value === DEFAULT_PILLS ? undefined : value;
};

/** Group headers are only clickable while they exist *and* the list multi-selects. */
export const groupSelectableOf = (state: PlaygroundState): boolean | undefined =>
  multiOf(state) && hasGroups(state) ? flag(state, "groupSelectable") : undefined;

/**
 * Whether the list may offer the typed query as a value. The offer is a *state* of
 * the search, not of the field: the same switch shows a row for `zzz` and nothing
 * for an empty box or a query that already names a row — so the stage reads this
 * flag and the popup decides.
 */
export const allowCreateOf = (state: PlaygroundState): boolean =>
  flag(state, "allowCreate");

/** The glow is a `gradient` affordance; no other variant paints one. */
export const glowIntensityOf = (state: PlaygroundState): string | undefined =>
  text(state, "variant") === "gradient" ? text(state, "glowIntensity") || undefined : undefined;

export const filterOnOf = (state: PlaygroundState): boolean => flag(state, "defaultFilter");

export const loadingOf = (state: PlaygroundState): boolean => flag(state, "loading");

export const disabledOf = (state: PlaygroundState): boolean => flag(state, "disabled");

export const variantOf = (state: PlaygroundState): string => text(state, "variant") || "flat";

export const toneOf = (state: PlaygroundState): string => text(state, "tone");

export const inputFillToneOf = (state: PlaygroundState): string =>
  text(state, "inputFillTone");

export const optionSelectedToneOf = (state: PlaygroundState): string =>
  text(state, "optionSelectedTone");

export const optionHoverToneOf = (state: PlaygroundState): string =>
  text(state, "optionHoverTone");

export const sizeOf = (state: PlaygroundState): string => text(state, "size") || "md";

/**
 * The rung the field and its popup draw themselves for. `desktop` is passed
 * explicitly rather than omitted — the stage prints what the reader sees, and
 * the desktop rung is the component's own default anyway.
 */
export const formatOf = (state: PlaygroundState): string =>
  text(state, "format") || "desktop";

export const cornerOf = (state: PlaygroundState): string | undefined =>
  text(state, "corner") || undefined;

export const panelVariantOf = (state: PlaygroundState): string | undefined =>
  text(state, "panelVariant") || undefined;

export const panelCornerOf = (state: PlaygroundState): string | undefined =>
  text(state, "panelCorner") || undefined;

export const leadingIconOf = (state: PlaygroundState): string | undefined =>
  text(state, "leadingIcon").trim() || undefined;

export const hideCaretOf = (state: PlaygroundState): boolean => flag(state, "hideCaret");

export const linesOf = (state: PlaygroundState): 1 | 2 | undefined => {
  const value = Number(text(state, "lines"));
  return value === 1 || value === 2 ? value : undefined;
};

export const placeholderOf = (state: PlaygroundState): string | undefined =>
  text(state, "placeholder") || undefined;

export const searchPlaceholderOf = (state: PlaygroundState): string | undefined =>
  text(state, "searchPlaceholder") || undefined;

export const emptyMessageOf = (state: PlaygroundState): string | undefined =>
  text(state, "emptyMessage") || undefined;

export const classOf = (state: PlaygroundState): string | undefined =>
  text(state, "className") || undefined;

export const validationOf = (state: PlaygroundState): string =>
  text(state, "validationStatus") || "none";

// ── The items ────────────────────────────────────────────────────────────────

/**
 * One row, built for the shape the control chose. `tags` are in every shape because
 * they are what the filter slice reads — a filter that only worked in one shape
 * would be a stage trick, not a demonstration.
 */
export function itemsOf(state: PlaygroundState): PickerItem[] {
  const shape = shapeOf(state);
  if (shape === "empty") return [];
  return ROWS.map((row) => {
    const item: PickerItem = { id: row.id, title: row.title };
    if (shape !== "plain") {
      item.subtitle = row.path;
      item.description = row.detail;
    }
    if (hasGroups(state)) item.group = row.group;
    if (shape === "rich" || shape === "custom") {
      item.icon = createElement(CustomIcon, { icon: row.icon, size: "sm" });
    }
    item.tags = [
      {
        label: row.stable ? FILTER_LABEL : "Draft",
        tone: row.stable ? "blue" : "neutral",
      },
    ];
    if (shape === "custom") {
      item.textValue = `${row.title} ${row.path}`;
      item.body = createElement(
        "span",
        { "data-body": row.id, className: "font-medium lowercase" },
        row.title,
      );
    }
    return item;
  });
}

/** The filter the `defaultFilter` control stands for, as the caller would write it. */
export function filterOf(state: PlaygroundState) {
  if (!filterOnOf(state)) return undefined;
  return {
    label: FILTER_LABEL,
    predicate: (item: PickerItem) =>
      Boolean(item.tags?.some((tag) => tag.label === FILTER_LABEL)),
  };
}

/** The ids the trigger is holding, whichever mode the field is in. */
export function selectedIdsOf(state: PlaygroundState): string[] {
  if (multiOf(state)) return pickedIdsOf(state);
  const one = selectionOf(state);
  return one === "none" ? [] : [one];
}

// ── The caption ──────────────────────────────────────────────────────────────

/**
 * Four sentences, each one a thing the DOM can be checked against: what the trigger
 * is announcing, how many rows the listbox holds and which of them say they are
 * selected, where the words currently on show came from, and what the popup's card
 * is wearing. A fifth joins them while the list is allowed to offer a value of its
 * own, because that is a claim about the listbox rather than about the field.
 */
export function pickerCaption(state: PlaygroundState): string {
  const shape = shapeOf(state);
  const multi = multiOf(state);
  const picked = selectedIdsOf(state);
  const parts: string[] = [];

  parts.push(
    multi
      ? `The trigger is a plain button holding ${picked.length === 1 ? "one chip" : `${picked.length} chips`}, and the list it opens is the component’s own state — no prop can force it open.`
      : picked.length === 0
        ? "The trigger is a plain button with nothing picked, so its whole accessible name is the placeholder text."
        : `The trigger is a plain button whose accessible name is the text of the picked row, “${picked[0]}”.`,
  );

  parts.push(
    shape === "empty"
      ? "No items were handed over, so the popup has nothing to render and the kit’s own empty sentence is what appears."
      : hasGroups(state)
        ? "Rows arrive under group headers, and the list itself stays a single listbox — a header is not an option."
        : "Every row is one option in one listbox, whatever it carries inside it.",
  );

  const fromCaller = [
    placeholderOf(state) ? "the trigger’s placeholder" : undefined,
    searchPlaceholderOf(state) ? "the search box’s hint" : undefined,
    emptyMessageOf(state) && shape === "empty" ? "the empty sentence" : undefined,
  ].filter(Boolean);
  parts.push(
    fromCaller.length === 0
      ? "Every word on show is one the kit supplies, because no text control has been typed in."
      : `The ${fromCaller!.join(" and the ")} came from the caller; the rest of the words are the kit’s own.`,
  );

  parts.push(
    variantOf(state) === "gradient"
      ? "The trigger is the gradient variant, so it paints a glow whose prominence is a prop of its own."
      : `The trigger paints the ${variantOf(state)} field surface${
          optionSelectedToneOf(state)
            ? `, while the picked rows inside the popup follow their own hue`
            : `, and the picked rows inside the popup follow the same hue as the field`
        }.`,
  );

  if (allowCreateOf(state)) {
    parts.push(
      "The list is allowed to offer what the caller never handed it: a query no row carries becomes one more option — the query itself — and it is the ring's last stop.",
    );
  }

  const format = formatOf(state);
  parts.push(
    format === "mobile"
      ? "This is the mobile rung, so the popup has left its anchor altogether: a sheet pinned to the bottom edge of the viewport and capped at 72% of it, with a grabber above the header, rows a thumb can hit, a search box big enough that the browser will not zoom, and the page behind it dimmed."
      : format === "tablet"
        ? "This is the tablet rung: the card stays where the field hung it and nothing is dropped — what changed is the dressing a thumb needs, a tighter search row and two chips on the trigger before the counter."
        : "This is the desktop rung, which is the card this page has always shown: hung under the field, measured against the viewport, nothing left out.",
  );

  return parts.join(" ");
}
