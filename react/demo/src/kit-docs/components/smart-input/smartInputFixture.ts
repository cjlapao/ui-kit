import type {
  GlowIntensity,
  GlassOpacity,
  GlassVibrancy,
  InputVariant,
  PanelSpecularMode,
  SmartInputSize,
  SmartVariable,
  SmartVariableGroup,
  SmartVariableResolution,
  SmartViewMode,
  SurfaceCorner,
  SurfaceTone,
  SurfaceVariant,
  TrueColor,
} from "@cjlapao/ui-kit";
import type { PlaygroundState } from "../../shared/playground/schema";
import {
  SMART_INPUT_SAMPLES,
  SMART_VARIABLE_GROUPS,
} from "../../shared/options";

/**
 * Everything the Smart Input stage and its tests need to know about the value
 * they are holding: the samples it opens with, the groups the picker offers, the
 * words the kit itself speaks, and readers that never guess.
 *
 * The stage owns the string — `value` is the value here, and every insertion,
 * removal and keystroke hands a whole new one back. The reports below count
 * tokens out of that string the way a reader would read them; the badge beside
 * the field is the kit's own count, and the preview test is where the two are
 * made to agree.
 */

export const STAGE_CLASS = "kit-docs-smart-stage";
/** Put on the control itself, so a test can find the box the kit drew. */
export const FIELD_CLASS = "kit-docs-smart-field";

export const ROWS_REPORT = "rows";
export const TOKENS_REPORT = "tokens";
export const MISSING_REPORT = "missing";
export const VIEW_REPORT = "view";

/* ── The value ───────────────────────────────────────────────────────────── */

export const SAMPLES = SMART_INPUT_SAMPLES;
export type SampleKey = keyof typeof SAMPLES;

/** The specimen the page opens with: tokens, a runtime value and a typo. */
export const DEFAULT_SAMPLE = "missing";

export const SAMPLE_LABELS: Record<string, string> = {
  url: "A URL built from tokens",
  env: "A connection string",
  missing: "Tokens, a runtime value and a typo",
  multiline: "A server block over four lines",
};

/** The value the stage and the snippet open with. */
export const SEED_VALUE: string = SAMPLES[DEFAULT_SAMPLE];

/* ── The variables ───────────────────────────────────────────────────────── */

export const GROUPS: SmartVariableGroup[] = SMART_VARIABLE_GROUPS;

/** The group the picker opens on, which is the first one the caller declared. */
export const FIRST_GROUP = GROUPS[0];

/** A token that names nothing: the flagging path, and it never resolves. */
export const UNRESOLVED_TOKEN = "{{ var::global::NOT_A_VARIABLE }}";
export const UNRESOLVED_NAME = "NOT_A_VARIABLE";

/** A declared variable with no value yet — a softer state than missing. */
export const RUNTIME_NAME = "BUILD_ID";

/**
 * What the demo's own resolver adds on top of the group lookup: product rules
 * the caller knows and the kit cannot. `NOT_A_VARIABLE` stays missing either
 * way, which is the point the page makes with them.
 */
export const CUSTOM_VALUES: Record<string, string> = {
  BUILD_ID: "build-4821",
  FEATURE_FLAGS: "beta,metrics",
};

/**
 * The resolver the stage hands over when the reader asks for one: the kit's own
 * lookup over the groups, with the derived answers in front of it. It cannot
 * return nothing — `SmartVariableResolver` always answers — so a name no group
 * declares comes back `missing`, which is why the badge survives it.
 */
export const resolveWithCustom = (variable: SmartVariable): SmartVariableResolution => {
  const derived = CUSTOM_VALUES[variable.name];
  if (derived !== undefined) return { value: derived, state: "resolved" };
  const definition = GROUPS.find((entry) => entry.id === variable.source)?.variables.find(
    (entry) => entry.key === variable.name,
  );
  if (!definition) return { value: "", state: "missing" };
  if (definition.runtime) return { value: "", state: "runtime" };
  const resolved = definition.value ?? definition.defaultValue ?? "";
  return resolved
    ? { value: resolved, state: "resolved" }
    : { value: "", state: "missing" };
};

/* ── Copy the demo writes, and the copy the kit speaks ───────────────────── */

export const PLACEHOLDER = "Type a value, or press + to insert a variable";
export const ARIA_LABEL = "Smart value";

/** `kit.smartinput.*`, verbatim from the English catalogue. */
export const CATALOG = {
  showValues: "Show values",
  showTokens: "Show tokens",
  insertVariable: "Insert variable",
  editValue: "Edit value",
  empty: "Empty",
  notFound: "not found",
  emptyValue: "empty",
} as const;

/** `kit.variablepicker.*`, verbatim from the same catalogue. */
export const PICKER = {
  title: "Insert variable",
  searchPlaceholder: "Search variables...",
  noVariables: "No variables available.",
  close: "Close",
} as const;

/** The English plural of `kit.smartinput.missing`, spelled out for a reader. */
export const missingBadge = (count: number): string =>
  `${count} missing`;

/** The title the missing badge carries. */
export const couldNotResolveTitle = (count: number): string =>
  count === 1
    ? "1 variable could not be resolved"
    : `${count} variables could not be resolved`;

/* ── Reading the state ───────────────────────────────────────────────────── */

const textOf = (state: PlaygroundState, id: string): string => {
  const value = state[id];
  return typeof value === "string" ? value : "";
};

const boolOf = (state: PlaygroundState, id: string, fallback: boolean): boolean =>
  typeof state[id] === "boolean" ? (state[id] as boolean) : fallback;

export const sampleOf = (state: PlaygroundState): string =>
  textOf(state, "sample") || DEFAULT_SAMPLE;

/** The string the stage opens with, before any editing. */
export const seedOf = (state: PlaygroundState): string =>
  SAMPLES[sampleOf(state)] ?? SEED_VALUE;

export const viewOf = (state: PlaygroundState): SmartViewMode =>
  (textOf(state, "view") || "token") as SmartViewMode;

export const autocompleteOf = (state: PlaygroundState): boolean =>
  boolOf(state, "autocomplete", true);

export const flagMissingOf = (state: PlaygroundState): boolean =>
  boolOf(state, "flagMissing", true);

/** Whether the demo hands the component a resolver of its own. */
export const customResolverOf = (state: PlaygroundState): boolean =>
  boolOf(state, "resolver", false);

export const multilineOf = (state: PlaygroundState): boolean =>
  boolOf(state, "multiline", false);

export const rowsOf = (state: PlaygroundState): number => {
  const rows = Number(state.rows ?? 4);
  return Number.isFinite(rows) && rows > 0 ? Math.round(rows) : 4;
};

export const disabledOf = (state: PlaygroundState): boolean =>
  boolOf(state, "disabled", false);

export const placeholderOf = (state: PlaygroundState): string =>
  textOf(state, "placeholder");

export const ariaLabelOf = (state: PlaygroundState): string =>
  textOf(state, "ariaLabel");

export const variantOf = (state: PlaygroundState): InputVariant =>
  (textOf(state, "variant") || "flat") as InputVariant;

export const toneOf = (state: PlaygroundState): TrueColor =>
  (textOf(state, "tone") || "blue") as TrueColor;

export const fillToneOf = (state: PlaygroundState): TrueColor | undefined =>
  (textOf(state, "fillTone") || undefined) as TrueColor | undefined;

export const sizeOf = (state: PlaygroundState): SmartInputSize =>
  (textOf(state, "size") || "md") as SmartInputSize;

export const cornerOf = (state: PlaygroundState): SurfaceCorner =>
  (textOf(state, "corner") || "auto") as SurfaceCorner;

export const glowOf = (state: PlaygroundState): GlowIntensity =>
  (textOf(state, "glow") || "subtle") as GlowIntensity;

export const panelVariantOf = (state: PlaygroundState): "auto" | SurfaceVariant =>
  (textOf(state, "panelVariant") || "auto") as "auto" | SurfaceVariant;

export const panelToneOf = (state: PlaygroundState): "auto" | SurfaceTone =>
  (textOf(state, "panelTone") || "auto") as "auto" | SurfaceTone;

export const panelCornerOf = (state: PlaygroundState): SurfaceCorner =>
  (textOf(state, "panelCorner") || "auto") as SurfaceCorner;

/** What the demo puts the field inside — the component knows nothing of it. */
export const hostOf = (state: PlaygroundState): string =>
  textOf(state, "host") || "none";

export const isGlassHost = (state: PlaygroundState): boolean =>
  hostOf(state) === "glass";

export const specularOf = (state: PlaygroundState): PanelSpecularMode =>
  (textOf(state, "specular") || "classic") as PanelSpecularMode;

export const vibrancyOf = (state: PlaygroundState): GlassVibrancy =>
  (textOf(state, "vibrancy") || "medium") as GlassVibrancy;

export const glassOpacityOf = (state: PlaygroundState): GlassOpacity =>
  (textOf(state, "glassOpacity") || "frosted") as GlassOpacity;

/* ── Counting tokens in the string ───────────────────────────────────────── */

/** Complete tokens, `{{ var::group::NAME }}` or `{{ env::group::NAME }}`. */
export const TOKEN_RE = /\{\{\s*(?:var|env)::([^}]+?)\s*\}\}/g;

export interface TokenSight {
  /** The whole token, braces included. */
  token: string;
  /** `global`, `deploy`, `service` — the group segment. */
  group: string;
  /** `APP_NAME`, `postgres` — the name the middle segment names. */
  name: string;
}

export const tokensIn = (value: string): TokenSight[] => {
  const sights: TokenSight[] = [];
  for (const match of value.matchAll(TOKEN_RE)) {
    const middle = match[1] ?? "";
    const parts = middle.split("::");
    sights.push({
      token: match[0],
      // The capture starts after `var::` / `env::`, so segment 0 is the group.
      group: (parts[0] ?? "").trim(),
      name: (parts[1] ?? "").trim(),
    });
  }
  return sights;
};

/** Is this name declared by any group the caller passed? */
export const declared = (group: string, name: string): boolean =>
  GROUPS.some(
    (entry) =>
      entry.id === group && entry.variables.some((variable) => variable.key === name),
  );

/**
 * The groups a given value actually names, with only the variables it names in
 * them — what the snippet prints. A value with no tokens at all still needs a
 * picker to open, so it gets the first group the caller declared.
 */
export const defaultGroupsInUse = (value: string): SmartVariableGroup[] => {
  const sights = tokensIn(value);
  if (sights.length === 0) return [GROUPS[0]];
  const used = new Map<string, string[]>();
  for (const sight of sights) {
    const names = used.get(sight.group) ?? [];
    if (sight.name && !names.includes(sight.name)) names.push(sight.name);
    used.set(sight.group, names);
  }
  const picked = GROUPS.filter((entry) => used.has(entry.id)).map((entry) => ({
    ...entry,
    variables: entry.variables.filter((variable) =>
      (used.get(entry.id) ?? []).includes(variable.key),
    ),
  }));
  // A token naming an unknown group still needs the groups that do exist.
  return picked.length > 0 ? picked : [GROUPS[0]];
};

/** A declared variable that resolves to nothing is empty, not missing. */
export const hasValue = (group: string, name: string): boolean => {
  const definition = GROUPS.find((entry) => entry.id === group)?.variables.find(
    (variable) => variable.key === name,
  );
  if (!definition) return false;
  // A `runtime` variable is declared and has no value yet — the softer of the
  // two states the kit draws, and the reason it is not counted as missing.
  return Boolean(definition.value ?? definition.defaultValue);
};

/** Tokens that name no declared variable — the kit's own definition of missing. */
export const missingTokens = (value: string, custom = false): TokenSight[] =>
  tokensIn(value).filter((sight) => {
    if (custom && CUSTOM_VALUES[sight.name] !== undefined) return false;
    return !declared(sight.group, sight.name);
  });

/* ── Sentences the stage prints about the string it holds ────────────────── */

export const tokensSentence = (value: string): string => {
  const sights = tokensIn(value);
  if (sights.length === 0) return "no tokens — the value is plain text";
  const names = sights.map((sight) => sight.name).join(", ");
  return `${sights.length} ${sights.length === 1 ? "token" : "tokens"} — ${names}`;
};

export const missingSentence = (value: string, flag: boolean, custom: boolean): string => {
  const missing = missingTokens(value, custom);
  if (!flag) {
    return missing.length === 0
      ? "every token names a declared variable"
      : `flagMissing is off, so ${missing.length} unresolvable ${
          missing.length === 1 ? "token passes" : "tokens pass"
        } unmarked`;
  }
  if (missing.length === 0) return "every token names a declared variable";
  return `${missingBadge(missing.length)} — ${missing
    .map((sight) => sight.name)
    .join(", ")}`;
};

export const viewSentence = (mode: SmartViewMode): string =>
  mode === "token"
    ? "the preview reads the tokens themselves"
    : "the preview reads what each token resolves to, and a secret stays masked";
