import { CapsuleBlueprintValueType } from "@cjlapao/ui-kit";
import type {
  CapsuleBlueprintParameter,
  DynamicFormFieldValue,
  InputVariant,
  KeyValuePair,
} from "@cjlapao/ui-kit";
import type { PlaygroundState, PlaygroundValue } from "../../shared/playground/schema";

/**
 * The data behind the Dynamic Form Field playground, and the one place the stage and its
 * tests get their wording from.
 *
 * A form field is a strange thing to playground: almost none of what the reader sees comes
 * from a prop of `DynamicFormField` itself. The control is chosen by `parameter.value_type`,
 * the label, hint, required marker and error are the parameter's own words routed through
 * `FormField`, and the entry style follows the card. So the interesting levers here are the
 * *parameter* — which branch to draw — and the handful of props that decide what the card
 * and the entry look like. Both live in this file, and every string the preview tests assert
 * is produced here rather than being written twice.
 */

export const STAGE_CLASS = "kit-docs-dynamic-form-field-stage";

/** Marks the div the stage wraps around whatever the component decides to draw. */
export const FIELD_ATTR = "data-dff-field";

export const FIELD_REPORT = "field";
export const ENTRY_REPORT = "entry";
export const CHROME_REPORT = "chrome";
export const HELP_REPORT = "help";
export const CHANGES_REPORT = "changes";

/** The help block truncates here; the component passes it to CollapsibleHelpText. */
export const HELP_LIMIT = 180;

/** What the kit's own strings say, read from the built-in catalogs. */
export const KIT = {
  helpTitle: "What is this?",
  selectPlaceholder: "Select…",
  listPlaceholder: "One entry per line",
  expand: "Show more",
  collapse: "Show less",
  addEntry: "Add entry",
  remove: "Remove",
  empty: "No entries yet.",
  deHelpTitle: "Was ist das?",
  deSelectPlaceholder: "Auswählen…",
  deListPlaceholder: "Ein Eintrag pro Zeile",
} as const;

/** A parameter type the kit has no branch for, to prove nothing is drawn for it. */
export const UNKNOWN_TYPE = "duration" as CapsuleBlueprintValueType;

const LONG_HELP =
  "The name the service registers under. It is used in DNS, so it has to be unique " +
  "within the environment, cannot be changed after the first deploy, and is the string " +
  "every dependent field resolves against when the blueprint is evaluated.";

export interface ParameterSpec {
  /** Choice value for the parameter control. */
  key: string;
  /** What the parameter control shows. */
  label: string;
  /** The parameter handed to the component, verbatim. */
  parameter: CapsuleBlueprintParameter;
  /** Which branch the reader is looking at. */
  branch: Branch;
  /** Which playground control edits this branch's value; `null` = the widget edits it. */
  valueField: string | null;
  /** Why an unrenderable parameter draws nothing, when that is the point. */
  absence?: string;
}

export type Branch = "text" | "secret" | "int" | "boolean" | "select" | "list" | "map" | "none";

export const PARAMETERS: ParameterSpec[] = [
  {
    key: "service_name",
    label: "Text with help",
    branch: "text",
    valueField: "textValue",
    parameter: {
      name: "Service name",
      key: "service_name",
      value_type: CapsuleBlueprintValueType.String,
      is_required: true,
      hint: "Lowercase, no spaces.",
      help: LONG_HELP,
    },
  },
  {
    key: "replicas",
    label: "Number others depend on",
    branch: "int",
    valueField: "intValue",
    parameter: {
      name: "Replicas",
      key: "replicas",
      value_type: CapsuleBlueprintValueType.Int,
      hint: "How many instances to run.",
      depends_on: ["region"],
    },
  },
  {
    key: "api_token",
    label: "Secret",
    branch: "secret",
    valueField: "textValue",
    parameter: {
      name: "API token",
      key: "api_token",
      value_type: CapsuleBlueprintValueType.String,
      is_secret: true,
      hint: "Stored encrypted; never shown again.",
    },
  },
  {
    key: "tls",
    label: "Checkbox",
    branch: "boolean",
    valueField: "flagValue",
    parameter: {
      name: "Enable TLS",
      key: "tls",
      value_type: CapsuleBlueprintValueType.Boolean,
      hint: "Terminate HTTPS at the ingress.",
    },
  },
  {
    key: "region",
    label: "Optional select",
    branch: "select",
    valueField: "selectValue",
    parameter: {
      name: "Region",
      key: "region",
      value_type: CapsuleBlueprintValueType.Select,
      hint: "Where the workload runs.",
      options: [
        { key: "eu-west-1", label: "Ireland" },
        { key: "us-east-1", label: "N. Virginia" },
        { key: "ap-northeast-1", label: "Tokyo" },
      ],
    },
  },
  {
    key: "tier",
    label: "Required select",
    branch: "select",
    valueField: "selectValue",
    parameter: {
      name: "Tier",
      key: "tier",
      value_type: CapsuleBlueprintValueType.Select,
      // The other spelling of the flag, so both paths get exercised.
      required: true,
      options: { free: "Free", team: "Team", enterprise: "Enterprise" },
    },
  },
  {
    key: "origins",
    label: "List",
    branch: "list",
    valueField: "listValue",
    parameter: {
      name: "Allowed origins",
      key: "origins",
      value_type: CapsuleBlueprintValueType.List,
      hint: "One origin per line.",
    },
  },
  {
    key: "env",
    label: "Key/value map",
    branch: "map",
    valueField: null,
    parameter: {
      name: "Environment",
      key: "env",
      value_type: CapsuleBlueprintValueType.Map,
      hint: "Injected into the container.",
    },
  },
  {
    key: "untyped",
    label: "No value type",
    branch: "none",
    valueField: null,
    absence: "the parameter declares no value_type",
    parameter: {
      name: "Mystery",
      key: "mystery",
      hint: "Nothing to draw for this one.",
    },
  },
  {
    key: "unknown",
    label: "Unknown value type",
    branch: "none",
    valueField: null,
    absence: `its value_type “${UNKNOWN_TYPE}” is not one the kit renders`,
    parameter: {
      name: "Retention",
      key: "retention",
      value_type: UNKNOWN_TYPE,
    },
  },
];

/** The entries a Map field opens with, so the code view and the preview agree. */
export const MAP_SEED: KeyValuePair[] = [
  { key: "NODE_ENV", value: "production" },
];

/** Every seed is a `PlaygroundValue`; the Map branch has none — its editor is the control. */
export const SEEDS: Record<string, PlaygroundValue> = {
  textValue: "payments-api",
  intValue: 2,
  flagValue: true,
  selectValue: "eu-west-1",
  listValue: "https://app.example\nhttps://admin.example",
};

export const PARAMETER_OPTIONS = PARAMETERS.map((spec) => ({
  label: spec.label,
  value: spec.key,
}));

export const DEFAULT_PARAMETER = "service_name";

/** The value a branch opens with, straight from the seed table. */
export function seedOf(spec: ParameterSpec): PlaygroundValue {
  return spec.valueField ? SEEDS[spec.valueField] : "";
}

export const specOf = (key: string): ParameterSpec =>
  PARAMETERS.find((each) => each.key === key) ?? PARAMETERS[0];

// ── Raw readers. An emptied control means the prop is absent, so these return "" ─────
// ── rather than a stand-in, and the stage and the builder both go through them. ───────

const text = (state: PlaygroundState, id: string, fallback = ""): string => {
  const raw = state[id];
  if (raw === undefined || raw === null) return fallback;
  const value = String(raw).trim();
  return value === "" ? fallback : value;
};

export const parameterKeyOf = (state: PlaygroundState): string =>
  text(state, "parameter", DEFAULT_PARAMETER);

export const specFor = (state: PlaygroundState): ParameterSpec =>
  specOf(parameterKeyOf(state));

export const branchOf = (state: PlaygroundState): Branch => specFor(state).branch;

export const errorOf = (state: PlaygroundState): string => text(state, "error");
export const visibleOf = (state: PlaygroundState): boolean => state.isVisible !== false;
export const sizeOf = (state: PlaygroundState): string => text(state, "size", "md");
export const variantOf = (state: PlaygroundState): string => text(state, "variant", "elevated");
export const toneOf = (state: PlaygroundState): string => text(state, "tone", "none");
export const cornerOf = (state: PlaygroundState): string =>
  text(state, "corner", "rounded-md");
export const paddingOf = (state: PlaygroundState): string => text(state, "padding", "md");
export const inputVariantOf = (state: PlaygroundState): InputVariant | "auto" =>
  text(state, "inputVariant", "auto") as InputVariant | "auto";
export const inputToneOf = (state: PlaygroundState): string => text(state, "inputTone");
export const inputFillToneOf = (state: PlaygroundState): string =>
  text(state, "inputFillTone");
export const helpTitleOf = (state: PlaygroundState): string => text(state, "helpTitle");
export const helpToneOf = (state: PlaygroundState): string => text(state, "helpTone");
export const disabledOf = (state: PlaygroundState): boolean => state.disabled === true;
export const readOnlyOf = (state: PlaygroundState): boolean => state.readOnly === true;
export const raisedSurfaceOf = (state: PlaygroundState): boolean =>
  state.raisedSurface === true;
export const classOf = (state: PlaygroundState): string => text(state, "className");

/** `listRows` only belongs to a List; everywhere else it must not be passed. */
export const listRowsOf = (state: PlaygroundState): number => {
  const raw = Number(state.listRows);
  return Number.isFinite(raw) && raw > 0 ? raw : 4;
};

/** A glass-only prop: "" means the prop is absent and the variant paints its own. */
export const glassOf = (state: PlaygroundState, id: string): string => text(state, id);

/** The see-through card variants, which are the only ones these four props reach. */
export const GLASS_VARIANTS = ["glass", "liquid-glass"] as const;

export const isGlassVariant = (variant: string): boolean =>
  (GLASS_VARIANTS as readonly string[]).includes(variant);

/** The value the field renders for a branch, read the same way by stage and builder. */
export function valueOf(state: PlaygroundState): DynamicFormFieldValue {
  const spec = specFor(state);
  switch (spec.branch) {
    case "boolean":
      return state.flagValue === true;
    case "int": {
      const raw = Number(state.intValue);
      return Number.isFinite(raw) ? raw : "";
    }
    case "list": {
      const raw = state.listValue;
      if (raw === undefined) return [];
      return String(raw)
        .split("\n")
        .map((line) => line.trim())
        .filter((line) => line !== "");
    }
    case "map":
      return MAP_SEED;
    case "select": {
      const raw = text(state, "selectValue");
      return raw === "(nothing yet)" ? "" : raw;
    }
    default:
      return text(state, "textValue");
  }
}

/** The value a branch opens with, as the code view prints it. */
export function valueLiteral(state: PlaygroundState): string {
  const value = valueOf(state);
  if (Array.isArray(value)) {
    if (value.length === 0) return "[]";
    const first = value[0] as KeyValuePair | string;
    if (typeof first === "object") {
      const pairs = (value as KeyValuePair[])
        .map((pair) => `{ key: ${JSON.stringify(pair.key)}, value: ${JSON.stringify(pair.value)} }`)
        .join(", ");
      return `[${pairs}]`;
    }
    return `[${(value as string[]).map((line) => JSON.stringify(line)).join(", ")}]`;
  }
  if (typeof value === "boolean") return String(value);
  if (typeof value === "number") return String(value);
  return JSON.stringify(value);
}

/** Which of the value controls belongs to the branch on screen. */
export const valueFieldOf = (state: PlaygroundState): string | null =>
  specFor(state).valueField;

// ── Wording the stage writes and the tests read back. ────────────────────────────────

export const BRANCH_WORDING: Record<Exclude<Branch, "none">, string> = {
  text: "a plain text entry",
  secret: "a masked entry — is_secret turns the same string branch into a password box",
  int: "a number entry",
  boolean:
    "a checkbox that carries its own label, so no second label is drawn above it",
  select: "a native select",
  list: "a textarea, one entry per line",
  map: "the kit's key/value editor, which brings its own label and hint",
};

/**
 * The line under the preview. Deliberately citation-free — the citations belong in the
 * props table and the prose, not in a caption the reader reads while dragging sliders.
 */
export function caption(state: PlaygroundState): string {
  const spec = specFor(state);
  const parts: string[] = [];
  if (spec.branch === "none") {
    parts.push(`${spec.parameter.name} draws nothing at all — ${spec.absence}`);
    return parts.join(". ");
  }
  parts.push(`“${spec.parameter.name}” draws ${BRANCH_WORDING[spec.branch]}`);
  const variant = variantOf(state);
  parts.push(
    variant === "plain"
      ? "the field sits on the page with no card of its own"
      : `the card is a ${variant} surface${
          toneOf(state) === "none" ? " with no tint" : ` tinted ${toneOf(state)}`
        }`,
  );
  const entry = inputVariantOf(state);
  parts.push(
    entry === "auto"
      ? "the entry's style follows the card"
      : `the entry forces its own ${entry} style`,
  );
  if (errorOf(state)) parts.push(`the field is reporting an error: “${errorOf(state)}”`);
  if (disabledOf(state)) parts.push("the control is disabled and reports nothing");
  else if (readOnlyOf(state)) parts.push("the control is read-only and reports nothing");
  if (!visibleOf(state)) parts.push("isVisible is off, so nothing is in the document");
  return parts.join("; ");
}
