import { compileMask } from "@cjlapao/ui-kit";
import type {
  ControlSize,
  InputMaskValueDetail,
  InputVariant,
  TrueColor,
} from "@cjlapao/ui-kit";
import type { PlaygroundState } from "../../shared/playground/schema";

/**
 * The stage's shared vocabulary: the sentinels the controls use, the readers the
 * preview and the tests read state through, and the sentences the reports speak.
 * Everything the tests assert by name is exported from this one module — a
 * re-exported alias has imported `undefined` before and turned a test into a
 * silent no-op.
 */

export const DEFAULT_MASK = "(999) 999-9999";

/** The entry control's off position: the field opens holding nothing. */
export const ENTRY_NONE = "none";

/**
 * The seeded entries, one per sample, raw as a user would paste them — the mask
 * is what lays them out. Deterministic by rule: the snippet and the pixels come
 * from these strings and from nothing else.
 */
export const SAMPLES: Record<string, string> = {
  phone: "5551234567",
  ssn: "123456789",
  serial: "z9-123-a999",
  withExtension: "555123456712345",
};

export const ENTRY_OPTIONS = [
  { value: ENTRY_NONE, label: "Nothing — the field opens empty" },
  { value: "phone", label: "A phone number" },
  { value: "ssn", label: "A social-security number" },
  { value: "serial", label: "A serial" },
  { value: "withExtension", label: "A phone number with an extension" },
];

/* ── The example picker ───────────────────────────────────────────────────── */

/** What the picker wears when the pattern matches none of the examples. */
export const PRESET_CUSTOM = "custom";

/**
 * Ready-made profiles the reader can jump the field to. They are **macros, not
 * a second axis of state**: picking one writes the mask — and, where the shape
 * needs them, the dictionary and the case rule — into the boxes above, so the
 * pattern the stage lays out and the one the snippet prints stay the same
 * strings, typed or chosen. Hex digits have no slot in the default
 * dictionary, so that profile brings its own `h` definition — both cases,
 * because colour codes are written either way.
 */
export const MASK_PRESETS: ReadonlyArray<{
  value: string;
  label: string;
  mask: string;
  definitions?: string;
  caseSensitive?: boolean;
}> = [
  { value: "phone", label: "A phone number", mask: "(999) 999-9999" },
  { value: "phoneExt", label: "A phone number with an extension", mask: "(999) 999-9999? x99999" },
  { value: "date", label: "A date", mask: "99/99/9999" },
  { value: "time", label: "A time", mask: "99:99" },
  { value: "ssn", label: "A social-security number", mask: "999-99-9999" },
  { value: "card", label: "A credit card", mask: "9999 9999 9999 9999" },
  { value: "licence", label: "A licence key", mask: "A*-999-A999", caseSensitive: true },
  { value: "hex", label: "A hex colour code", mask: "#hhhhhh", definitions: '{"h":"[0-9a-fA-F]"}' },
];

export const PRESET_OPTIONS = [
  ...MASK_PRESETS.map(({ value, label }) => ({ value, label })),
  { value: PRESET_CUSTOM, label: "Custom pattern" },
];

/** Which example the pattern matches — anything else reads as custom. */
export const presetOf = (mask: string): string =>
  MASK_PRESETS.find((preset) => preset.mask === mask)?.value ?? PRESET_CUSTOM;

/** Class the preview test uses to find the stage, and the report names under it. */
export const STAGE_CLASS = "kit-docs-mask-stage";
export const SHOWN_REPORT = "shown";
export const MODEL_REPORT = "model";

/* ── Readers: state in, typed values out ─────────────────────────────────── */

const text = (state: PlaygroundState, id: string, fallback: string): string => {
  const value = state[id];
  return typeof value === "string" && value.length > 0 ? value : fallback;
};

const flag = (state: PlaygroundState, id: string, fallback: boolean): boolean =>
  typeof state[id] === "boolean" ? (state[id] as boolean) : fallback;

export const maskOf = (state: PlaygroundState): string =>
  text(state, "mask", DEFAULT_MASK);

export const slotCharOf = (state: PlaygroundState): string =>
  text(state, "slotChar", "_");

/**
 * The definitions box parsed: a JSON object of slot character to regex
 * source. Anything that is not such an object — bad JSON, an array, an empty
 * map — is simply no dictionary; the field then speaks the default language.
 */
export const parseDefinitions = (raw: unknown): Record<string, string> | undefined => {
  if (typeof raw !== "string" || raw.trim() === "") return undefined;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return undefined;
  }
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    return undefined;
  }
  const out: Record<string, string> = {};
  for (const [char, source] of Object.entries(parsed as Record<string, unknown>)) {
    if (char.length > 0 && typeof source === "string") out[char] = source;
  }
  return Object.keys(out).length > 0 ? out : undefined;
};

export const definitionsOf = (state: PlaygroundState): Record<string, string> | undefined =>
  parseDefinitions(state.definitions);

export const caseSensitiveOf = (state: PlaygroundState): boolean =>
  flag(state, "caseSensitive", false);

export const entryOf = (state: PlaygroundState): string =>
  text(state, "entry", ENTRY_NONE);

export const seedOf = (state: PlaygroundState): string | undefined => {
  const entry = entryOf(state);
  return entry === ENTRY_NONE ? undefined : SAMPLES[entry];
};

export const autoClearOf = (state: PlaygroundState): boolean =>
  flag(state, "autoClear", true);

export const unmaskOf = (state: PlaygroundState): boolean =>
  flag(state, "unmask", false);

export const disabledOf = (state: PlaygroundState): boolean =>
  flag(state, "disabled", false);

export const readOnlyOf = (state: PlaygroundState): boolean =>
  flag(state, "readOnly", false);

export const sizeOf = (state: PlaygroundState): ControlSize =>
  text(state, "size", "md") as ControlSize;

export const variantOf = (state: PlaygroundState): InputVariant =>
  text(state, "variant", "flat") as InputVariant;

/**
 * The hue — or `undefined` for the kit's own decision. An explicit `blue` and
 * the "the kit decides" swatch both land there: the component reaches blue
 * without being told, and telling it changes nothing.
 */
export const toneOf = (state: PlaygroundState): TrueColor | undefined => {
  const value = state.tone;
  return typeof value === "string" && value.length > 0 && value !== "blue"
    ? (value as TrueColor)
    : undefined;
};

/* ── Sentences the reports speak ─────────────────────────────────────────── */

/** What the model holds, as the last `onValueChange` reported it. */
export const modelSentence = (detail: InputMaskValueDetail | null): string =>
  detail === null
    ? "nothing has been typed yet, so onValueChange has not fired"
    : `onValueChange reports value ${JSON.stringify(detail.value)} and rawValue ${JSON.stringify(detail.rawValue)}`;

/**
 * Required slots in a pattern — every testable position before the optional
 * `?`. The engine compiles the same dictionary the stage will lay out with,
 * so a defined `h` and a case-exact `A` count as the slots they are.
 */
export const requiredSlotCount = (
  mask: string,
  definitions?: Record<string, string>,
  caseSensitive?: boolean,
): number =>
  compileMask(mask, "_", { definitions, caseSensitive }).slots.filter(
    (slot) => slot.test !== null && slot.required,
  ).length;

/**
 * The line under the stage, said entirely from the controls' state — the same
 * facts the snippet encodes, in prose. Claims here are claims the preview test
 * fires keys at.
 */
export const inputMaskCaption = (state: PlaygroundState): string => {
  const mask = maskOf(state);
  const slotChar = slotCharOf(state);
  const definitions = definitionsOf(state);
  const caseSensitive = caseSensitiveOf(state);
  const slots = requiredSlotCount(mask, definitions, caseSensitive);
  const definedChars = definitions ? Object.keys(definitions) : [];
  const clauses: string[] = [
    `${slots} required slot${slots === 1 ? "" : "s"} — 9 takes a digit, ${
      caseSensitive
        ? "a takes a lowercase letter and A an uppercase one"
        : "a takes a letter"
    }, * takes either, and every other character is a literal the field fills in and steps over`,
  ];
  if (definedChars.length > 0) {
    clauses.push(
      `${definedChars.map((char) => JSON.stringify(char)).join(", ")} ${
        definedChars.length === 1 ? "takes" : "take"
      } a character class of your own from the definitions dictionary`,
    );
  }
  if (mask.includes("?")) {
    clauses.push("everything past the ? is optional, so the entry is complete without it");
  }
  clauses.push(
    slotChar === "_"
      ? "unfilled slots wear the default _ while you edit"
      : `unfilled slots wear ${JSON.stringify(slotChar)} while you edit`,
  );
  clauses.push(
    autoClearOf(state)
      ? "blur before the required slots are full clears the field"
      : "autoClear is off, so blur leaves a half-typed entry visible",
  );
  clauses.push(
    unmaskOf(state)
      ? "the model carries the raw entry, literals and placeholders stripped"
      : "the model carries the masked text, with the raw entry reported beside it",
  );
  if (disabledOf(state)) {
    clauses.push("the field is disabled — out of the tab order and announced off");
  } else if (readOnlyOf(state)) {
    clauses.push("the field is read-only — its text is selectable, keystrokes are ignored");
  }
  const seed = seedOf(state);
  if (seed !== undefined) {
    clauses.push(`it opens seeded with ${JSON.stringify(seed)} laid out over the pattern`);
  }
  return `This field is laid out by ${JSON.stringify(mask)}: ${clauses.join("; ")}.`;
};
