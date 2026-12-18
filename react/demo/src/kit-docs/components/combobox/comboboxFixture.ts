import type {
  ComboboxOption,
  ComboboxOptionInput,
} from "@cjlapao/ui-kit";

/** The kit's own shorthand: a bare string is `{ value }` (`Combobox.tsx:57`). */
export const normalise = (option: ComboboxOptionInput): ComboboxOption =>
  typeof option === "string" ? { value: option } : option;

/**
 * The facts this page's three views share: the stage reads them out of the
 * document, the preview test asserts against the same strings, and the code
 * builder reads the same state the stage was handed. Nothing here is a guess
 * about the component — every claim is either a literal from `Combobox.tsx`
 * (cited where a reader might want to check it) or something the DOM says.
 */

export const STAGE_CLASS = "kit-docs-combobox-stage";
/** Marks the wrapper the stage put around the field, so tests can scope to it. */
export const FIELD_ATTR = "data-cb-field";

/** `data-report` names for the five narrated facts. */
export const FIELD_REPORT = "field";
export const LIST_REPORT = "list";
export const POPUP_REPORT = "popup";
export const CURSOR_REPORT = "cursor";
export const EVENTS_REPORT = "events";

/** What the kit itself says, from `common/i18n/builtIn/en.ts:219-224`. */
export const KIT = {
  emptyMessage: "No matching options. Keep typing to use what you entered.",
  clear: "Clear",
  showOptions: "Show options",
  loading: "Loading…",
} as const;

/** The same four lines in German, for the Internationalization topic. */
export const KIT_DE = {
  emptyMessage:
    "Keine passenden Optionen. Weiter tippen, um den eingegebenen Wert zu verwenden.",
  clear: "Löschen",
  showOptions: "Optionen anzeigen",
  loading: "Wird geladen…",
} as const;

/** The `data-slot` `Combobox` writes on its portaled popup (`Combobox.tsx:469`). */
export const POPUP_SLOT = "combobox-popup";

/* -------------------------------------------------------------------------- *
 * The option lists
 * -------------------------------------------------------------------------- */

export type OptionSetId = "regions" | "fruit" | "kinds" | "none";

export const OPTION_SETS: Record<OptionSetId, ComboboxOptionInput[]> = {
  // Rich rows: label, description, icon — and one row nobody may choose.
  regions: [
    { value: "eu-west-1", label: "Ireland", description: "eu-west-1", icon: "Globe" },
    { value: "eu-central-1", label: "Frankfurt", description: "eu-central-1", icon: "Globe" },
    { value: "us-east-1", label: "N. Virginia", description: "us-east-1", icon: "Globe" },
    { value: "us-west-2", label: "Oregon", description: "us-west-2", icon: "Globe" },
    { value: "ap-northeast-1", label: "Tokyo", description: "ap-northeast-1", icon: "Globe" },
    {
      value: "ap-southeast-2",
      label: "Sydney",
      description: "Not enabled for this account",
      icon: "Globe",
      disabled: true,
    },
  ],
  // Bare strings: `{ value }` shorthand, so the label is the value.
  fruit: ["Apple", "Apricot", "Banana", "Blackberry", "Cherry", "Fig"],
  // Short enough that the cursor wraps inside a screen.
  kinds: ["function", "method", "type", "file"],
  // Nothing to choose — the field is still free text, which is the whole point.
  none: [],
};

export const OPTION_SET_OPTIONS = [
  { label: "Regions", value: "regions" },
  { label: "Fruit", value: "fruit" },
  { label: "Kinds", value: "kinds" },
  { label: "Nothing yet", value: "none" },
];

/** How many rows the reader would see before any filtering. */
export const rowCount = (id: OptionSetId): number => OPTION_SETS[id].length;

/** The rows a given query survives — the component's own rule (`Combobox.tsx:313-321`). */
export const filteredRows = (id: OptionSetId, query: string): ComboboxOption[] => {
  const rows = OPTION_SETS[id].map(normalise);
  if (!query) return rows;
  const needle = query.toLowerCase();
  return rows.filter(
    (row) =>
      row.value.toLowerCase().includes(needle) ||
      (row.label ?? "").toLowerCase().includes(needle),
  );
};

/** The rows the keyboard cursor may land on, in the component's own order. */
export const stepOrder = (id: OptionSetId, query: string): number[] =>
  filteredRows(id, query)
    .map((row, index) => (row.disabled ? -1 : index))
    .filter((index) => index >= 0);

/* -------------------------------------------------------------------------- *
 * Raw state readers — an emptied control means the prop is absent, not ""
 * -------------------------------------------------------------------------- */

const text = (state: Record<string, unknown>, key: string): string =>
  String(state[key] ?? "").trim();

const flag = (state: Record<string, unknown>, key: string): boolean =>
  Boolean(state[key]);

export const optionSetOf = (state: Record<string, unknown>): OptionSetId => {
  const id = text(state, "optionSet");
  return id === "fruit" || id === "kinds" || id === "none" ? id : "regions";
};

export const valueOf = (state: Record<string, unknown>): string =>
  String(state.value ?? "");
export const placeholderOf = (state: Record<string, unknown>): string | undefined =>
  text(state, "placeholder") || undefined;
export const sizeOf = (state: Record<string, unknown>): string =>
  text(state, "size") || "md";
export const variantOf = (state: Record<string, unknown>): string =>
  text(state, "variant") || "flat";
export const hueOf = (state: Record<string, unknown>): string => text(state, "accent");
/** `tone ?? color ?? "blue"` — which of the two props the reader is exercising. */
export const accentSourceOf = (state: Record<string, unknown>): string =>
  text(state, "accentSource") || "tone";
export const fillToneOf = (state: Record<string, unknown>): string =>
  text(state, "inputFillTone");
export const selectedToneOf = (state: Record<string, unknown>): string =>
  text(state, "optionSelectedTone");
export const hoverModeOf = (state: Record<string, unknown>): string =>
  text(state, "optionHoverMode") || "auto";
export const hoverToneOf = (state: Record<string, unknown>): string =>
  text(state, "optionHoverTone");
/** The prop's value, or undefined when the reader left the wash alone. */
export const optionHoverToneProp = (
  state: Record<string, unknown>,
): string | undefined => {
  const mode = hoverModeOf(state);
  if (mode === "selected") return "selected";
  if (mode === "hue") return hoverToneOf(state) || undefined;
  return undefined;
};
export const validationStatusOf = (state: Record<string, unknown>): string =>
  text(state, "validationStatus") || "none";
export const errorOf = (state: Record<string, unknown>): boolean => flag(state, "error");
export const leadingIconOf = (state: Record<string, unknown>): string | undefined =>
  text(state, "leadingIcon") || undefined;
export const linesOf = (state: Record<string, unknown>): 1 | 2 | undefined => {
  const raw = text(state, "lines");
  return raw === "1" || raw === "2" ? (Number(raw) as 1 | 2) : undefined;
};
export const clearableOf = (state: Record<string, unknown>): boolean =>
  state.clearable === undefined ? true : flag(state, "clearable");
export const panelVariantOf = (state: Record<string, unknown>): string =>
  text(state, "panelVariant") || "auto";
export const panelToneOf = (state: Record<string, unknown>): string =>
  text(state, "panelTone") || "auto";
export const panelCornerOf = (state: Record<string, unknown>): string =>
  text(state, "panelCorner") || "auto";
export const raisedSurfaceOf = (state: Record<string, unknown>): boolean =>
  flag(state, "raisedSurface");
export const visibleRowsOf = (state: Record<string, unknown>): number => {
  const raw = Number(state.visibleRows ?? 6);
  return Number.isFinite(raw) && raw > 0 ? Math.round(raw) : 6;
};
export const listClassNameOf = (state: Record<string, unknown>): string | undefined =>
  text(state, "listClassName") || undefined;
export const classNameOf = (state: Record<string, unknown>): string | undefined =>
  text(state, "className") || undefined;
export const disabledOf = (state: Record<string, unknown>): boolean => flag(state, "disabled");
export const readOnlyOf = (state: Record<string, unknown>): boolean => flag(state, "readOnly");
export const loadingOf = (state: Record<string, unknown>): boolean => flag(state, "loading");
export const loadingMessageOf = (state: Record<string, unknown>): string | undefined =>
  loadingOf(state) ? text(state, "loadingMessage") || undefined : undefined;
export const emptyMessageOf = (state: Record<string, unknown>): string | undefined =>
  text(state, "emptyMessage") || undefined;
export const withOnSelectOf = (state: Record<string, unknown>): boolean =>
  flag(state, "withOnSelect");

/** The surface the popup card should be wearing once "auto" is resolved. */
export const SURFACE_VARIANT_FOR_FIELD: Record<string, string> = {
  flat: "outlined",
  elevated: "elevated",
  gradient: "elevated",
  ghost: "subtle",
  underline: "subtle",
  glass: "glass",
};

export const resolvedPanelVariant = (state: Record<string, unknown>): string => {
  const asked = panelVariantOf(state);
  if (asked !== "auto") return asked;
  return SURFACE_VARIANT_FOR_FIELD[variantOf(state)] ?? "outlined";
};

/* -------------------------------------------------------------------------- *
 * The caption under the preview — reader-facing, so no citations in here
 * -------------------------------------------------------------------------- */

export function caption(state: Record<string, unknown>, typed?: string): string {
  const set = optionSetOf(state);
  // The reader may have typed into the field since the last control moved, and the field
  // keeps whatever they typed — so the caption is told what the entry really holds.
  const text = typed ?? valueOf(state);
  const rows = filteredRows(set, text);
  const blocked = rows.filter((row) => row.disabled).length;
  const bits: string[] = [];

  if (disabledOf(state)) {
    bits.push("the entry is disabled, so the list never opens");
  } else if (readOnlyOf(state)) {
    bits.push("the entry is read-only, so the list never opens");
  } else if (loadingOf(state)) {
    bits.push(
      `the list holds ${loadingMessageOf(state) || KIT.loading} and the cursor has no row to land on`,
    );
  } else if (rows.length === 0) {
    bits.push(
      text
        ? `nothing matches “${text}”, and the field still keeps it as the value`
        : `the list holds ${KIT.emptyMessage}`,
    );
  } else {
    bits.push(`${rows.length} row${rows.length === 1 ? "" : "s"} in the list`);
    if (blocked > 0) {
      bits.push(`${blocked} of them is disabled, so the cursor steps over it`);
    }
  }

  const source = accentSourceOf(state);
  if (hueOf(state) && source !== "neither") {
    bits.push(
      source === "both"
        ? `the accent is asked for as both tone and color`
        : `the accent arrives through ${source === "color" ? "color, the alias" : "tone"}`,
    );
  } else {
    bits.push("the accent is the kit default, blue");
  }

  bits.push(
    `the card is ${resolvedPanelVariant(state)}${
      panelToneOf(state) === "auto" ? " and untinted" : ` in ${panelToneOf(state)}`
    }`,
  );
  // One contextual affordance in the trailing slot (`Combobox.tsx:449-450, 627-643`).
  const trailing = loadingOf(state)
    ? KIT.loading
    : clearableOf(state) && text !== "" && !disabledOf(state) && !readOnlyOf(state)
      ? KIT.clear
      : KIT.showOptions;
  bits.push(`the trailing control offers ${trailing}`);
  return bits.join("; ") + ".";
}
