import type { PlaygroundState } from "../../shared/playground/schema";
import type {
  GlassOpacity,
  GlassVibrancy,
  InputVariant,
  KeyValuePair,
  KeyValueArrayFieldSize,
  KeyValueArrayFieldVariant,
  PanelCorner,
  PanelPadding,
  PanelSpecularMode,
  SurfaceTone,
  TrueColor,
} from "@cjlapao/ui-kit";

/* -------------------------------------------------------------------------- *
 * One fixture for the playground, the stage and both test files: the copy the
 * page prints, the class hooks the tests find the kit's own elements by, and
 * the readers that turn playground state into props. Nothing here styles
 * anything, and nothing here is invented — every string is either typed by the
 * reader, seeded by `SEED_ROWS`, or the catalog copy the component falls back
 * to when a prop stays off.
 * -------------------------------------------------------------------------- */

/** Stage hooks. The kit draws the field; these only say where to look. */
export const STAGE_CLASS = "kit-docs-kv-stage";
export const FIELD_CLASS = "kit-docs-kv-field";

/** What the stage reports about the array it is holding. */
export const ROWS_REPORT = "rows";
export const DUPLICATE_REPORT = "duplicate";
export const LIMIT_REPORT = "limit";

/** The words the field opens with, all three of them the reader's to change. */
export const LABEL = "Deployment metadata";
export const HINT = "Handed to the container at start-up.";
/** Long enough to pass the 200-character cut, so the explainer really does fold. */
export const HELP =
  "Keys are compared after trimming, so a trailing space hides a collision rather than causing one. A repeated key silently loses the earlier value once the map is serialised, which is why both halves of the pair are marked rather than only the second.";
export const ERROR = "At least one entry is required.";

/** The pairs the field opens with, and the repeat the duplicate switch brings. */
export const SEED_ROWS: KeyValuePair[] = [
  { key: "region", value: "eu-west-1" },
  { key: "REPLICAS", value: "3" },
  { key: "host", value: "localhost" },
  { key: "port", value: "27017" },
];
export const REPEATED_KEY = SEED_ROWS[0].key;
export const REPEATED_VALUE = "us-east-1";

/** Copy the reader can type over the catalog's, so the names move with it. */
export const KEY_LABEL_OVERRIDE = "Setting";
export const VALUE_LABEL_OVERRIDE = "Setting value";
export const ADD_LABEL_OVERRIDE = "Add setting";
export const EMPTY_STATE_OVERRIDE = "Nothing stored yet.";

/** Every string the catalog supplies while the matching prop stays off. */
export const CATALOG_KEY = "Key";
export const CATALOG_VALUE = "Value";
export const CATALOG_ADD = "Add entry";
export const CATALOG_EMPTY = "No entries yet.";
export const CATALOG_DUPLICATE = "Duplicate key";
export const CATALOG_REMOVE = "Remove";
/** The help disclosure's own words, hardcoded in the component. */
export const HELP_EXPAND = "Show more";
export const HELP_COLLAPSE = "Show less";

/** `Remove {key} {index}` — the column copy, lower-cased as the kit lower-cases it. */
export const removeName = (index: number, column: string = CATALOG_KEY): string =>
  `Remove ${column.toLowerCase()} ${index}`;
/** `Limit of {max} reached`, next to a disabled add button. */
export const limitNote = (max: number): string => `Limit of ${max} reached`;

/* ── Readers: playground state → the props the component receives ─────────── */

const textOf = (state: PlaygroundState, id: string): string =>
  typeof state[id] === "string" ? (state[id] as string) : "";

const boolOf = (state: PlaygroundState, id: string, fallback: boolean): boolean =>
  typeof state[id] === "boolean" ? (state[id] as boolean) : fallback;

/** How many rows the fixture seeds. The field may hold more or fewer after edits. */
export const countOf = (state: PlaygroundState): number => {
  const raw = Number(textOf(state, "rows") || "4");
  return Number.isFinite(raw) ? raw : 4;
};

/** The duplicate switch only means something once two rows can share a key. */
export const duplicatesOf = (state: PlaygroundState): boolean =>
  boolOf(state, "duplicate", false) && countOf(state) >= 2;

/** The array the stage opens with, and the one the snippet prints. */
export const rowsOf = (state: PlaygroundState): KeyValuePair[] => {
  const base = SEED_ROWS.slice(0, countOf(state));
  if (!duplicatesOf(state) || base.length < 2) return base;
  // The last row repeats the first key: both of them get flagged.
  return [...base.slice(0, -1), { key: base[0].key, value: REPEATED_VALUE }];
};

/** `0` is the control's own word for *no cap*, which the prop spells as absent. */
export const capOf = (state: PlaygroundState): number | undefined => {
  const max = Number(state.maxRows ?? 0);
  return Number.isFinite(max) && max > 0 ? max : undefined;
};

export const flagOf = (state: PlaygroundState): boolean =>
  boolOf(state, "flag", true);
export const disabledOf = (state: PlaygroundState): boolean =>
  boolOf(state, "disabled", false);
export const visibleOf = (state: PlaygroundState): boolean =>
  boolOf(state, "visible", true);
export const raisedOf = (state: PlaygroundState): boolean =>
  boolOf(state, "raised", false);

export const labelOf = (state: PlaygroundState): string => textOf(state, "label") || LABEL;
export const hintOf = (state: PlaygroundState): string | undefined =>
  textOf(state, "hint") || undefined;
export const helpOf = (state: PlaygroundState): string | undefined =>
  textOf(state, "help") || undefined;
export const errorOf = (state: PlaygroundState): string | undefined =>
  textOf(state, "error") || undefined;
export const keyLabelOf = (state: PlaygroundState): string | undefined =>
  textOf(state, "keyLabel") || undefined;
export const valueLabelOf = (state: PlaygroundState): string | undefined =>
  textOf(state, "valueLabel") || undefined;
export const addLabelOf = (state: PlaygroundState): string | undefined =>
  textOf(state, "addLabel") || undefined;
export const emptyStateOf = (state: PlaygroundState): string | undefined =>
  textOf(state, "emptyState") || undefined;

/** What the two headings, the two placeholders and the row names say. */
export const keyColumnOf = (state: PlaygroundState): string =>
  keyLabelOf(state) ?? CATALOG_KEY;
export const valueColumnOf = (state: PlaygroundState): string =>
  valueLabelOf(state) ?? CATALOG_VALUE;
export const addTextOf = (state: PlaygroundState): string =>
  addLabelOf(state) ?? CATALOG_ADD;
export const emptyTextOf = (state: PlaygroundState): string =>
  emptyStateOf(state) ?? CATALOG_EMPTY;

export const variantOf = (state: PlaygroundState): KeyValueArrayFieldVariant =>
  (textOf(state, "variant") || "outlined") as KeyValueArrayFieldVariant;
export const toneOf = (state: PlaygroundState): SurfaceTone =>
  (textOf(state, "tone") || "none") as SurfaceTone;
export const cornerOf = (state: PlaygroundState): PanelCorner =>
  (textOf(state, "corner") || "auto") as PanelCorner;
export const paddingOf = (state: PlaygroundState): PanelPadding =>
  (textOf(state, "padding") || "sm") as PanelPadding;
export const glassOpacityOf = (state: PlaygroundState): GlassOpacity | undefined =>
  (textOf(state, "glassOpacity") || undefined) as GlassOpacity | undefined;
export const vibrancyOf = (state: PlaygroundState): GlassVibrancy | undefined =>
  (textOf(state, "vibrancy") || undefined) as GlassVibrancy | undefined;
export const specularOf = (state: PlaygroundState): PanelSpecularMode | undefined =>
  (textOf(state, "specularMode") || undefined) as PanelSpecularMode | undefined;

/** Variants whose surface is see-through, so the glass controls apply. */
export const GLASS_VARIANTS: KeyValueArrayFieldVariant[] = [
  "glass",
  "liquid-glass",
  "default",
];
export const isGlass = (state: PlaygroundState): boolean =>
  GLASS_VARIANTS.includes(variantOf(state));

export const inputVariantOf = (state: PlaygroundState): "auto" | InputVariant =>
  (textOf(state, "inputVariant") || "auto") as "auto" | InputVariant;
export const inputToneOf = (state: PlaygroundState): TrueColor | undefined =>
  (textOf(state, "inputTone") || undefined) as TrueColor | undefined;
export const fillToneOf = (state: PlaygroundState): TrueColor | undefined =>
  (textOf(state, "fillTone") || undefined) as TrueColor | undefined;
export const sizeOf = (state: PlaygroundState): KeyValueArrayFieldSize =>
  (textOf(state, "size") || "sm") as KeyValueArrayFieldSize;

/* ── Readouts the stage prints about the array it holds ───────────────────── */

export const rowsSentence = (rows: KeyValuePair[]): string => {
  if (rows.length === 0) return "no rows";
  const pairs = rows.map((pair) => `${pair.key || "∅"}=${pair.value || "∅"}`).join(", ");
  return `${rows.length} ${rows.length === 1 ? "row" : "rows"} — ${pairs}`;
};

/** Which rows repeat a key, counted the way the component counts them. */
export const repeatedIndexes = (rows: KeyValuePair[]): number[] => {
  const seen = new Map<string, number>();
  const flagged: number[] = [];
  rows.forEach((pair, index) => {
    const key = pair.key.trim();
    if (!key) return;
    const first = seen.get(key);
    if (first === undefined) {
      seen.set(key, index);
      return;
    }
    if (!flagged.includes(first)) flagged.push(first);
    if (!flagged.includes(index)) flagged.push(index);
  });
  return flagged.sort((a, b) => a - b);
};

export const duplicateSentence = (rows: KeyValuePair[], flag: boolean): string => {
  if (!flag) return "duplicate flagging is off, so a repeated key passes unmarked";
  const flagged = repeatedIndexes(rows);
  if (flagged.length === 0) return "no key repeats, so nothing is flagged";
  const words = flagged.map((index) => `row ${index + 1}`).join(" and ");
  return `${words} ${flagged.length === 1 ? "repeats" : "repeat"} a key, so both carry “${CATALOG_DUPLICATE}”`;
};

export const limitSentence = (cap: number | undefined): string =>
  cap === undefined
    ? "the add button never runs out of room"
    : `the field is capped at ${cap} rows — past them the add button disables and “${limitNote(cap)}” appears beside it`;
