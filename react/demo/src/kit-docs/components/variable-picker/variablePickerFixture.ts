import type { PlaygroundState } from "../../shared/playground/schema";
import type {
  ControlSize,
  OptionRowTone,
  SmartVariable,
  SmartVariableDefinition,
  SmartVariableGroup,
  SmartVariableResolution,
  SurfaceCorner,
  SurfaceTone,
  SurfaceVariant,
  TrueColor,
} from "@cjlapao/ui-kit";

/**
 * The facts the Variable Picker page states about itself, in one place.
 *
 * The component is a card, not a field with a popup: a `Panel` holding a header, a
 * `SearchBar` and a `Tabs` strip whose panel holds the rows. Everything the stage
 * reports is therefore read off that card — how many tabs were built and what each
 * badge says, whether the header's close button exists at all, what a row's resolved
 * span shows for a secret, which token the badge carries in its `title`, and which
 * words came from the kit rather than from the caller.
 */

export const STAGE_CLASS = "kit-docs-variable-picker-stage";

/** The stage puts this on the wrapper around the picker; the card is its child. */
export const CARD_ATTR = "data-vp-card";

export const CARD_REPORT = "card";
export const HEADER_REPORT = "header";
export const SEARCH_REPORT = "search";
export const TABS_REPORT = "tabs";
export const ROWS_REPORT = "rows";

/* ── The catalogue words this component shows ─────────────────────────────── */

/** `kit.variablepicker.*`, verbatim from the English catalogue. */
export const PICKER = {
  title: "Insert variable",
  noMatches: "Nothing matches “{term}”.",
  noGroupVariables: "No {label} variables.",
  searchPlaceholder: "Search variables...",
  noVariables: "No variables available.",
  close: "Close",
} as const;

/** The two German strings this page quotes, verbatim from the German catalogue. */
export const PICKER_DE = {
  title: "Variable einfügen",
  searchPlaceholder: "Variablen durchsuchen...",
} as const;

/** What a secret's resolved value renders as — a literal in the component. */
export const MASK = "••••••";

/* ── The data the picker is handed ────────────────────────────────────────── */

const ENVIRONMENT: SmartVariableGroup = {
  id: "app",
  label: "Environment",
  tone: "violet",
  variables: [
    {
      key: "REGION",
      label: "Region",
      description: "Where the capsule runs",
      value: "eu-west-1",
    },
    {
      key: "STAGE",
      label: "Stage",
      description: "Which release lane this is",
      value: "prod",
    },
    {
      key: "TIMEZONE",
      label: "Timezone",
      description: "Set only once the capsule has been claimed",
    },
  ],
};

const SECRETS: SmartVariableGroup = {
  id: "secrets",
  label: "Secrets",
  tone: "rose",
  variables: [
    {
      key: "API_KEY",
      label: "API key",
      description: "Sent as a bearer token",
      value: "sk-live-9f2c",
      secret: true,
    },
    {
      key: "WEBHOOK_SECRET",
      label: "Webhook secret",
      description: "Never returned by the API",
      secret: true,
    },
  ],
};

/** A group that names no hue, so its rows fall back to the picker's own `tone`. */
const RUNTIME: SmartVariableGroup = {
  id: "infra",
  label: "Runtime",
  variables: [
    {
      key: "PORT",
      label: "Port",
      type: "env",
      description: "The container’s listen port",
      value: "8080",
    },
    {
      key: "MEMORY_LIMIT",
      label: "Memory limit",
      description: "Read from the host at start",
      value: "512Mi",
    },
  ],
};

/** A group with nothing in it — the tab exists, the list does not. */
const DRAFTS: SmartVariableGroup = {
  id: "drafts",
  label: "Drafts",
  variables: [],
};

export const SHAPES = ["full", "one", "blank", "none"] as const;
export type Shape = (typeof SHAPES)[number];

export const SHAPE_LABELS: Record<Shape, string> = {
  full: "Three groups",
  one: "One group",
  blank: "A group with no variables",
  none: "No groups at all",
};

export const DEFAULT_SHAPE: Shape = "full";

export const GROUPS_BY_SHAPE: Record<Shape, SmartVariableGroup[]> = {
  full: [ENVIRONMENT, SECRETS, RUNTIME],
  one: [ENVIRONMENT],
  blank: [DRAFTS],
  none: [],
};

/** A variable name no group contains, for the filtered-to-nothing sentence. */
export const DEAD_WORD = "zzz";

/** A word that only a description holds, to prove the search reads descriptions. */
export const DESCRIPTION_WORD = "bearer";

/** A word that only a variable *name* holds, not its label. */
export const NAME_WORD = "MEMORY";

/** The token a row's badge carries in its `title`. */
export const tokenOf = (group: SmartVariableGroup, key: string): string =>
  `{{ var::${group.id}::${key} }}`;

/** The env-typed token, whose badge prefix is `ENV` rather than `VAR`. */
export const ENV_TOKEN = "{{ env::infra::PORT }}";

/** The row labels, in order, for the active shape. */
export const labelsOf = (state: PlaygroundState): string[] =>
  groupsOf(state)
    .flatMap((group) => group.variables)
    .map((variable) => variable.label ?? variable.key);

/**
 * The rule the stage and the printed snippet share: a variable with a `value` is
 * resolved, one without is missing. The `runtime` flag on a definition never reaches
 * the component — `groupToVariables` drops it — so only this function decides.
 */
export const RESOLVER = (
  variable: SmartVariable,
): SmartVariableResolution =>
  variable.value
    ? { state: "resolved", value: variable.value }
    : { state: "missing", value: "" };

/* ── Reading the controls ─────────────────────────────────────────────────── */

const raw = (state: PlaygroundState, id: string): string => {
  const value = state[id];
  if (value === undefined || value === null) return "";
  return typeof value === "string" ? value : String(value);
};

const flag = (state: PlaygroundState, id: string, fallback: boolean): boolean => {
  const value = state[id];
  if (typeof value === "boolean") return value;
  if (value === undefined || value === null) return fallback;
  return Boolean(value);
};

export const shapeOf = (state: PlaygroundState): Shape => {
  const value = raw(state, "shape");
  return (SHAPES as readonly string[]).includes(value)
    ? (value as Shape)
    : DEFAULT_SHAPE;
};

export const groupsOf = (state: PlaygroundState): SmartVariableGroup[] =>
  GROUPS_BY_SHAPE[shapeOf(state)];

/** Every variable of the shape, with the source its group gives it. */
export const variablesOf = (state: PlaygroundState): SmartVariable[] =>
  groupsOf(state).flatMap((group) =>
    group.variables.map((definition) => toVariable(group, definition)),
  );

const toVariable = (
  group: SmartVariableGroup,
  definition: SmartVariableDefinition,
): SmartVariable => {
  const type = definition.type ?? "var";
  return {
    fullToken: `{{ ${type}::${group.id}::${definition.key} }}`,
    type,
    source: group.id,
    name: definition.key,
    label: definition.label,
    description: definition.description,
    value: definition.value,
    defaultValue: definition.defaultValue,
    secret: definition.secret,
  };
};

export const resolveOf = (state: PlaygroundState): boolean =>
  flag(state, "resolve", true);

export const closableOf = (state: PlaygroundState): boolean =>
  flag(state, "closable", true);

export const toneOf = (state: PlaygroundState): TrueColor | "" =>
  raw(state, "tone") as TrueColor | "";

export const optionHoverToneOf = (state: PlaygroundState): OptionRowTone | "" =>
  raw(state, "optionHoverTone") as OptionRowTone | "";

export const inputFillToneOf = (state: PlaygroundState): TrueColor | "" =>
  raw(state, "inputFillTone") as TrueColor | "";

export const variantOf = (state: PlaygroundState): SurfaceVariant =>
  (raw(state, "variant") || "elevated") as SurfaceVariant;

export const panelToneOf = (state: PlaygroundState): "auto" | SurfaceTone =>
  (raw(state, "panelTone") || "auto") as "auto" | SurfaceTone;

export const cornerOf = (state: PlaygroundState): SurfaceCorner =>
  (raw(state, "corner") || "auto") as SurfaceCorner;

export const sizeOf = (state: PlaygroundState): ControlSize =>
  (raw(state, "size") || "md") as ControlSize;

export const raisedSurfaceOf = (state: PlaygroundState): boolean =>
  flag(state, "raisedSurface", false);

export const initialSearchOf = (state: PlaygroundState): string =>
  raw(state, "initialSearch");

export const titleOf = (state: PlaygroundState): string => raw(state, "title");

export const classOf = (state: PlaygroundState): string => raw(state, "className");

/** The literal the snippet prints for `groups`, shaped by the `shape` control. */
export const groupsLiteral = (state: PlaygroundState): string => {
  const groups = groupsOf(state);
  if (groups.length === 0) return "[];";
  const body = groups
    .map((group) => {
      const lines: string[] = ["  {"];
      lines.push(`    id: ${JSON.stringify(group.id)},`);
      lines.push(`    label: ${JSON.stringify(group.label)},`);
      if (group.tone) lines.push(`    tone: ${JSON.stringify(group.tone)},`);
      if (group.emptyMessage) {
        lines.push(`    emptyMessage: ${JSON.stringify(group.emptyMessage)},`);
      }
      if (group.icon) lines.push(`    icon: ${JSON.stringify(group.icon)},`);
      if (group.variables.length === 0) {
        // An empty group prints an empty array rather than a pair of bare brackets
        // across two lines: it is what the caller wrote, and it stays readable.
        lines.push("    variables: [],");
        lines.push("  },");
        return lines.join("\n");
      }
      lines.push("    variables: [");
      for (const definition of group.variables) {
        const parts = [`key: ${JSON.stringify(definition.key)}`];
        if (definition.label) parts.push(`label: ${JSON.stringify(definition.label)}`);
        if (definition.description) {
          parts.push(`description: ${JSON.stringify(definition.description)}`);
        }
        if (definition.type) parts.push(`type: ${JSON.stringify(definition.type)}`);
        if (definition.value) parts.push(`value: ${JSON.stringify(definition.value)}`);
        if (definition.secret) parts.push("secret: true");
        lines.push(`      { ${parts.join(", ")} },`);
      }
      lines.push("    ],");
      lines.push("  },");
      return lines.join("\n");
    })
    .join("\n");
  return `[\n${body}\n];`;
};

/** One line of the Code view: what the card is holding right now. */
export const variableCaption = (state: PlaygroundState): string[] => {
  const shape = shapeOf(state);
  const groups = groupsOf(state);
  const parts: string[] = [];
  if (shape === "none") {
    parts.push(
      `groups is ${"[]"}, so the card has no tabs and reads “${PICKER.noVariables}”`,
    );
  } else if (shape === "blank") {
    parts.push(
      `the one group holds no variables, so its panel reads “${PICKER.noGroupVariables.replace("{label}", DRAFTS.label.toLowerCase())}”`,
    );
  } else {
    parts.push(
      `${groups.length} group${groups.length === 1 ? "" : "s"} became ${groups.length} tab${groups.length === 1 ? "" : "s"}, each badge holding its own filtered count`,
    );
  }
  if (!resolveOf(state)) {
    parts.push(
      "no resolve, so a row shows its label, its description and its token badge and nothing else",
    );
  } else {
    parts.push(
      `resolve is wired, so secrets print ${MASK} and a variable with no value prints in rose`,
    );
  }
  if (!closableOf(state)) {
    parts.push(
      "no onClose, so the header has no close button and Escape does nothing at all",
    );
  }
  if (titleOf(state)) {
    parts.push(`the header says “${titleOf(state)}”, the caller’s own words`);
  } else if (groups.length > 0) {
    parts.push(`the header says “${PICKER.title}”, the kit’s word`);
  }
  if (initialSearchOf(state)) {
    parts.push(`the search box opened already holding “${initialSearchOf(state)}”`);
  }
  if (optionHoverToneOf(state) === "selected") {
    parts.push(
      "optionHoverTone asks the rows to wear the hue the group already wears",
    );
  } else if (optionHoverToneOf(state)) {
    parts.push(
      `optionHoverTone overrules the neutral row blend with ${optionHoverToneOf(state)}`,
    );
  } else if (groups.length > 0) {
    parts.push(
      "the rows wash neutral under the pointer, because optionHoverTone was left alone",
    );
  }
  return parts;
};
