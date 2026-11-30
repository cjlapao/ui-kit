/**
 * The Smart Value fixture: what the stage prints itself as, what it claims to
 * have rendered, and the source lines the page quotes.
 *
 * `SmartValue` has nine props and no rest spread, so the interesting half of the
 * page is not the props — it is what the four outcomes look like and who names
 * them. The badges are the component's only voice, so the stage reads the
 * document rather than restating the knobs: how many badges there are, which of
 * them carry the unresolvable marker, whether the secret arrived masked, what
 * the eye is currently called, and whether it is sitting at `opacity-0` waiting
 * for a pointer.
 */
import type { PropDoc } from "../../shared/A11ySections";
import type { KeyboardBinding } from "../../shared/A11ySections";

/* ------------------------------------------------------------------ markers */

export const ROOT_ATTR = "data-kit-docs-smart-value";
export const STAGE_ATTR = "data-kit-docs-smart-value-stage";
export const VALUE_ATTR = "data-kit-docs-smart-value-value";
export const CAPTION_ATTR = "data-kit-docs-smart-value-caption";
export const FACT_ATTR = "data-kit-docs-smart-value-fact";
export const HINT_ATTR = "data-kit-docs-smart-value-hint";
export const STAGE_CLASS = "kit-docs-smart-value-stage";

/**
 * The badge is the one element in the kit carrying all four of these, so the
 * selector cannot land on the surrounding spans or the eye.
 */
export const BADGE_SELECTOR = '[class*="font-mono"][class*="select-none"]';
export const TOGGLE_SELECTOR = "button";

/* -------------------------------------------------------------------- data */

/** The one group the demo declares; `id` is what a token's middle segment names. */
export const GROUP_ID = "app";
export const GROUP_LABEL = "Environment";

/** A definition, by the name its token carries. */
export interface Seed {
  key: string;
  value?: string;
  defaultValue?: string;
  secret?: boolean;
  runtime?: boolean;
  label?: string;
  description?: string;
}

/**
 * The definitions behind the demo value. `TIMEOUT` is deliberately absent: the
 * token that names it is spelled in caps and only matches when the group declares
 * it as `Timeout`, which is the case-insensitive fallback in `findDefinition`
 * doing its job.
 */
export const SEEDS: Record<string, Seed> = {
  REGION: { key: "REGION", value: "eu-west-1", label: "Region", description: "Where the capsule runs." },
  EMPTY: { key: "EMPTY", value: "", label: "Optional suffix" },
  SECRET: { key: "SECRET", value: "s3cr3t", secret: true, label: "Registry token" },
  BOOT: { key: "BOOT", runtime: true, label: "Boot command" },
  TIMEOUT: { key: "Timeout", value: "30", label: "Startup timeout" },
};

/** The field's default: five outcomes and the text around them. */
export const VALUE_TEXT =
  "deploy {{env::app::REGION}} with {{var::app::SECRET}} at {{var::app::BOOT}}, " +
  "empty {{var::app::EMPTY}}, case {{var::app::TIMEOUT}}, missing {{env::app::NOPE}}";

/** The token that is never declared, whatever the levers say. */
export const MISSING_TOKEN = "{{env::app::NOPE}}";

/** The name the group declares for the token spelled `TIMEOUT`. */
export const MIXED_CASE_KEY = "Timeout";

/* ----------------------------------------------------------- the resolver */

/** What the caller's resolver says about the token it is handed. */
export const RESOLVER_STATES = ["resolved", "runtime", "missing"] as const;
export type ResolverState = (typeof RESOLVER_STATES)[number];

/** The value the caller's resolver returns for the `resolved` answer. */
export const CALLER_VALUE = "fra-1.internal";

/* --------------------------------------------------------------- the facts */

export interface ValueFacts {
  /** How many badges the value produced. */
  badges: number;
  /** How many literal runs sit between them. */
  runs: number;
  /** Badges carrying the dashed rim and the `!` — a token no group has ever declared. */
  flagged: number;
  /** The aria-hidden `!` spans the badges hold, which should track `flagged`. */
  markers: number;
  /** Badges whose text is the mask rather than a value. */
  masked: number;
  /** Whether the string rendered as one plain span, badges and eye both absent. */
  plain: boolean;
  /** Badges per pill tone, read off the classes the theme handed them. `blue`
   *  is the fallback a badge wears when no group gave it a tone. */
  tones: { emerald: number; violet: number; rose: number; amber: number; blue: number };
  /** The badge texts, in document order. */
  labels: string[];
  /** The badges' `title` attributes, which are the dictionary's sentences. */
  titles: string[];
  /** The eye's accessible name, or null when there is no eye at all. */
  toggle: string | null;
  /** Whether the eye is waiting on a pointer or a focus. */
  hidden: boolean;
}

export const EMPTY_VALUE_FACTS: ValueFacts = {
  badges: 0,
  runs: 0,
  flagged: 0,
  markers: 0,
  masked: 0,
  plain: false,
  tones: { emerald: 0, violet: 0, rose: 0, amber: 0, blue: 0 },
  labels: [],
  titles: [],
  toggle: null,
  hidden: false,
};

const toneOf = (className: string): keyof ValueFacts["tones"] | null => {
  for (const tone of ["emerald", "violet", "rose", "amber", "blue"] as const) {
    if (className.includes(`${tone}-`)) return tone;
  }
  return null;
};

/** Read what the component rendered, from the DOM rather than from the knobs. */
export function factsOf(root: HTMLElement): ValueFacts {
  const badges = Array.from(root.querySelectorAll<HTMLElement>(BADGE_SELECTOR));
  const tones: ValueFacts["tones"] = { emerald: 0, violet: 0, rose: 0, amber: 0, blue: 0 };
  let flagged = 0;
  let masked = 0;
  let markers = 0;
  const labels: string[] = [];
  const titles: string[] = [];

  for (const badge of badges) {
    const className = badge.className ?? "";
    const tone = toneOf(className);
    if (tone) tones[tone] += 1;
    if (className.includes("border-dashed")) flagged += 1;
    // The `!` is the rim rendered a second time, inside an aria-hidden span; the
    // label a reader hears is the rest of the badge.
    const marker = badge.querySelector<HTMLElement>('[aria-hidden="true"]');
    if (marker) markers += 1;
    const markerText = marker ? (marker.textContent ?? "") : "";
    const text = (badge.textContent ?? "").replace(markerText, "").trim();
    if (text.includes("••••••")) masked += 1;
    labels.push(text);
    const title = badge.getAttribute("title");
    if (title) titles.push(title);
  }

  const button = root.querySelector<HTMLElement>(TOGGLE_SELECTOR);
  // The literal runs are the badge row's own children that are not badges: the
  // plain spans `SmartValueParts` puts between the pills.
  const parents = new Set(badges.map((badge) => badge.parentElement));
  let runs = 0;
  for (const parent of parents) {
    if (!parent) continue;
    for (const child of Array.from(parent.children)) {
      const element = child as HTMLElement;
      if (element.tagName !== "SPAN") continue;
      if ((element.className ?? "").includes("font-mono")) continue;
      if (!(element.textContent ?? "").trim()) continue;
      runs += 1;
    }
  }
  const host = root.querySelector<HTMLElement>(`[${VALUE_ATTR}]`);
  const plain = badges.length === 0 && (host?.textContent ?? "").trim().length > 0;

  return {
    badges: badges.length,
    runs,
    flagged,
    markers,
    masked,
    plain,
    tones,
    labels,
    titles,
    toggle: button ? (button.getAttribute("aria-label") ?? button.textContent ?? "").trim() : null,
    hidden: button ? (button.className ?? "").includes("opacity-0") : false,
  };
}

/** Cheap equality, so a MutationObserver watching the document stays affordable. */
export function sameFacts(a: ValueFacts, b: ValueFacts): boolean {
  return (
    a.badges === b.badges &&
    a.runs === b.runs &&
    a.flagged === b.flagged &&
    a.markers === b.markers &&
    a.masked === b.masked &&
    a.plain === b.plain &&
    a.tones.emerald === b.tones.emerald &&
    a.tones.violet === b.tones.violet &&
    a.tones.rose === b.tones.rose &&
    a.tones.amber === b.tones.amber &&
    a.toggle === b.toggle &&
    a.hidden === b.hidden &&
    a.labels.join("\n") === b.labels.join("\n") &&
    a.titles.join("\n") === b.titles.join("\n")
  );
}

/** One line under the value: what the document currently is. */
export function captionOf(facts: ValueFacts): string {
  if (facts.plain) {
    return "one plain span holding the string: the component returns before the badge " +
      "row exists, so there is no pill without a token in it and no disabled eye — the " +
      "className is the only thing that survives.";
  }
  if (facts.badges === 0) {
    return "no badges, and the string is empty — the parts renderer printed nothing " +
      "between the wrapper and the eye.";
  }
  const parts = [
    `${facts.badges} badge${facts.badges === 1 ? "" : "s"} and ${facts.runs} run${
      facts.runs === 1 ? "" : "s"
    } of literal text`,
  ];
  if (facts.flagged > 0)
    parts.push(
      `${facts.flagged} of them wearing the dashed rim and an aria-hidden ! (${facts.markers} marker span${
        facts.markers === 1 ? "" : "s"
      })`,
    );
  if (facts.masked > 0) parts.push(`${facts.masked} arrived masked`);
  if (facts.toggle) {
    parts.push(
      `the eye is named "${facts.toggle}" and is ${facts.hidden ? "waiting on a pointer or a focus" : "visible on its own"}`,
    );
  }
  return `${parts.join(", ")}.`;
}

/** The readings the stage prints beside the value. */
export function factRowsOf(facts: ValueFacts): { label: string; value: string }[] {
  return [
    { label: "Badges", value: String(facts.badges) },
    { label: "Literal runs", value: String(facts.runs) },
    { label: "Dashed and marked", value: String(facts.flagged) },
    { label: "Masked", value: String(facts.masked) },
    { label: "Plain span", value: facts.plain ? "yes — no tokens" : "no" },
    { label: "By pill tone", value: toneSummary(facts) },
    { label: "The eye says", value: facts.toggle ?? "there is no eye" },
    { label: "Revealed by", value: facts.hidden ? "hover or focus" : "always shown" },
  ];
}

function toneSummary(facts: ValueFacts): string {
  const seen = Object.entries(facts.tones).filter(([, count]) => count > 0);
  if (seen.length === 0) return "none";
  return seen.map(([tone, count]) => `${tone} ${count}`).join(", ");
}

/** The one line under the controls. Every branch is a consequence of the state. */
export const STAGE_HINT =
  "The eye is the value's only control and everything else in it is text. A pill is not a " +
  "button and has no tab stop; it is also select-none, so it cannot even be selected, " +
  "which leaves the literal runs between the badges as the copyable half of the string.";

/* --------------------------------------------------------------- keyboard */

/**
 * The bindings the source really implements. There is exactly one interactive
 * element in the component and it is a native `button`, which is why the table
 * names the browser's own activation rather than a handler.
 */
export const VALUE_KEYS: KeyboardBinding[] = [
  {
    keys: ["Tab"],
    action:
      "Moves to the eye, which is a real <button type=\"button\"> rather than a div told to " +
      "look like one, and the only focusable node the value owns. The badges are spans with " +
      "a title and no tab stop, and the ! marker is aria-hidden, so a reader passing through " +
      "hears the accessible name and nothing else.",
  },
  {
    keys: ["Enter", "Space"],
    action:
      "Turns the value over, because the kit attaches no key handler of its own: activation " +
      "is the browser's on a native button, and what changes is the badge text — VAR:NAME and " +
      "ENV:NAME on one side, the resolved values on the other.",
  },
];

/** Keys the value deliberately ignores, and why that is the right answer. */
export const VALUE_KEYLESS: KeyboardBinding[] = [
  {
    keys: ["Any key"],
    action:
      "SmartValue reads no keys at all. It has one focusable node, that node is a button, and " +
      "everything else is text — so there is nothing a key could be asked to do.",
  },
  {
    keys: ["Arrow"],
    action:
      "No arrow key moves anything. The badges are not a list with a cursor: they are inline " +
      "pills in a wrapping flex row, and their order is the order the tokens appear in the " +
      "string.",
  },
  {
    keys: ["Escape"],
    action:
      "Escape closes nothing, because nothing opens. The tooltip on a badge is the native " +
      "title attribute the browser owns, and the eye's tip is the tooltip component's to " +
      "dismiss.",
  },
];

/* -------------------------------------------------------------------- i18n */

/**
 * Keys the badge and its neighbours ask the dictionary for. `SmartValue` itself
 * asks for none of them, which is the point of the topic: the editable twin does,
 * the read-only one does not.
 */
export const TRANSLATED = [
  { text: "not found", owner: "kit.smartinput.notFound" },
  { text: "empty", owner: "kit.smartinput.emptyValue" },
  { text: "{token} — no such variable", owner: "kit.smartinput.noSuchVariable" },
  { text: "{token} — no value", owner: "kit.smartinput.noValue" },
  { text: "{token} → {value}", owner: "kit.smartinput.resolvesTo" },
  { text: "Show values", owner: "kit.smartinput.showValues" },
  { text: "Show tokens", owner: "kit.smartinput.showTokens" },
] as const;

/** Copy the components write in English, whatever the page's language is. */
export const ENGLISH_ONLY = [
  {
    key: "the eye's name",
    text: "Show values, or Show tokens, as two literals in SmartValue",
  },
  {
    key: "the badge prefix",
    text: "VAR and ENV, which echo the token's own grammar rather than prose",
  },
  {
    key: "the mask",
    text: "six middle dots in value view for anything declared secret — in token view the badge prints the name",
  },
  { key: "the runtime value", text: "[KEY] — square brackets around the key, from the default resolver" },
  { key: "the icon button's fallback", text: "Icon button, for a control nobody named" },
] as const;

/** Namespaces a reader might expect and will not find in any catalog. */
export const NEVER_TRANSLATED = [
  "kit.smartvalue.notFound",
  "kit.smartvalue.showValues",
  "kit.smartvalue.emptyValue",
] as const;

/* -------------------------------------------------------------- quotations */

/** The files the page quotes, by the path the reader can open. */
export const QUOTE_FILES = {
  value: "react/src/components/SmartValue.tsx",
  parts: "react/src/components/SmartVariableParts.tsx",
  model: "common/utils/smartVariables.ts",
  input: "react/src/components/SmartInput.tsx",
  button: "react/src/components/IconButton.tsx",
} as const;

export type QuoteFile = keyof typeof QUOTE_FILES;

/**
 * `[title, lines, file]`. Every line is verbatim from the file it names — the
 * snippet test reads the file and fails if any of them has stopped being true.
 */
export const EXCERPT_GROUPS: [string, string[], string][] = [
  [
    "The token, as the grammar defines it",
    [
      "export const SMART_VAR_REGEX =",
      "  /\\{\\{\\s*(var|env)::([a-zA-Z0-9_\\-.]+)::([a-zA-Z0-9_\\-.]+)\\s*\\}\\}/g;",
    ],
    QUOTE_FILES.model,
  ],
  [
    "Split once, for every renderer",
    [
      "export const splitSmartValue = (value: string): SmartValuePart[] => {",
      "  const parts: SmartValuePart[] = [];",
      "  if (!value) return parts;",
    ],
    QUOTE_FILES.model,
  ],
  [
    "A case slip is the common failure",
    [
      "  const definition =",
      "    group.variables.find((entry) => entry.key === variable.name) ??",
      "    group.variables.find(",
      "      (entry) => entry.key.toLowerCase() === variable.name.toLowerCase(),",
      "    );",
    ],
    QUOTE_FILES.model,
  ],
  [
    "What the default resolver will not invent",
    [
      "    if (definition.runtime) {",
      "      return { value: `[${definition.key}]`, state: \"runtime\" };",
      "    }",
      "",
      "    const value = definition.value ?? definition.defaultValue ?? \"\";",
      "    return value",
      "      ? { value, state: \"resolved\" }",
      "      : { value: \"\", state: \"missing\" };",
    ],
    QUOTE_FILES.model,
  ],
  [
    "The badge asks the dictionary",
    [
      "    if (mode === \"token\") {",
      "      const prefix = variable.type === \"env\" ? \"ENV\" : \"VAR\";",
      "      return `${prefix}:${variable.name}`;",
      "    }",
      "    if (unknown) return t(\"kit.smartinput.notFound\");",
      "    if (empty) return t(\"kit.smartinput.emptyValue\");",
      "    if (found?.definition.secret || variable.secret) return \"••••••\";",
      "    return resolution?.value || t(\"kit.smartinput.emptyValue\");",
    ],
    QUOTE_FILES.parts,
  ],
  [
    "The title is built before the mask is thought of",
    [
      "    if (resolution)",
      "      return t(\"kit.smartinput.resolvesTo\", {",
      "        token: variable.fullToken,",
      "        value: resolution.value,",
      "      });",
    ],
    QUOTE_FILES.parts,
  ],
  [
    "Two failures that used to look the same",
    [
      "  // \"No such variable\" and \"declared but has no value\" are different problems",
      "  // and used to render identically, so a typo looked the same as an unset",
      "  // default.",
      "  const empty = !unknown && state === \"missing\";",
    ],
    QUOTE_FILES.parts,
  ],
  [
    "One view colours by group, the other by outcome",
    [
      "const STATE_TONES: Record<SmartVariableState, TrueColor> = {",
      "  resolved: \"emerald\",",
      "  runtime: \"violet\",",
      "  missing: \"rose\",",
      "};",
    ],
    QUOTE_FILES.parts,
  ],
  [
    "The eye, named in English",
    [
      "        srLabel={viewMode === \"token\" ? \"Show values\" : \"Show tokens\"}",
      "        tooltip={viewMode === \"token\" ? \"Show values\" : \"Show tokens\"}",
      "          !alwaysShowToggle &&",
      "            \"opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100\",",
    ],
    QUOTE_FILES.value,
  ],
  [
    "No token, no toggle",
    [
      "  if (!hasSmartVariables(value)) {",
      "    return <span className={className}>{value}</span>;",
      "  }",
    ],
    QUOTE_FILES.value,
  ],
  [
    "The editable twin asks the dictionary",
    [
      "  const toggleLabel = t(",
      "    viewMode === \"token\"",
      "      ? \"kit.smartinput.showValues\"",
      "      : \"kit.smartinput.showTokens\",",
      "  );",
    ],
    QUOTE_FILES.input,
  ],
  [
    "The only focusable node, and how it is named",
    [
      "    const { \"aria-label\": ariaLabel, title, type = \"button\", ...restProps } = rest;",
      "    const computedAriaLabel = ariaLabel ?? srLabel;",
      "    const computedTitle = tooltip ? undefined : (title ?? computedAriaLabel);",
    ],
    QUOTE_FILES.button,
  ],
];

/* --------------------------------------------------------------- the tables */

export const VALUE_TABLE_TITLES = [
  "SmartValueProps",
  "SmartValuePartsProps and SmartVariableBadgeProps",
  "SmartVariableGroup and SmartVariableDefinition",
] as const;

const SHARED_PROPS =
  "Inherited by both: `value` is the string to split, `groups` is what the tokens are " +
  "looked up in, `resolve` overrides that lookup, `mode` says which side of the token to " +
  "print and `flagMissing` decides whether an unresolvable token says so in token view too.";

export const VALUE_TABLES: PropDoc[][] = [
  [
    {
      name: "value",
      type: "string",
      description:
        "The string to render. With no token in it the component returns a plain <span> and " +
        "no eye at all; the split is the shared splitSmartValue, the same one SmartInput's " +
        "preview and the Vue twin use.",
    },
    {
      name: "groups",
      type: "SmartVariableGroup[]",
      default: "[]",
      description:
        "What the tokens are matched against. With none, no token can be judged unknown — " +
        "`unknown` needs a group to fail in — so a page that drives everything through " +
        "`resolve` sees nothing flagged and no group tone to wear.",
    },
    {
      name: "resolve",
      type: "SmartVariableResolver",
      description:
        "Turns a token into a display value. Defaults to a lookup over `groups` that reports " +
        "`value`, then `defaultValue`, then missing; product rules belong here rather than in " +
        "the kit.",
    },
    {
      name: "defaultViewMode",
      type: "SmartViewMode",
      default: '"token"',
      description:
        "Which side to open on. It is the initial state of a `useState`, so changing it later " +
        "means remounting the value — the eye, not this prop, is the runtime switch.",
    },
    {
      name: "flagMissing",
      type: "boolean",
      default: "true",
      description:
        "Adds the dashed rim and the ! marker to a token with no definition, in token view as " +
        "well as value view. The marker itself is aria-hidden; the badge's `title` carries the " +
        "sentence.",
    },
    {
      name: "tone",
      type: "TrueColor",
      default: '"blue"',
      description:
        "The accent the eye wears. It colours the icon button only — the badges take the " +
        "group's tone in token view and the resolution state's in value view.",
    },
    {
      name: "alwaysShowToggle",
      type: "boolean",
      default: "false",
      description:
        "Leaves the eye at full opacity instead of `opacity-0` until the row is hovered or " +
        "focused. The hover rule is `group-hover` with `group-focus-within` beside it, so a " +
        "keyboard reader reveals it the same way a pointer does.",
    },
    {
      name: "className",
      type: "string",
      description:
        "Added to the outer span, which is an inline-flex row of badges plus the eye. Without " +
        "tokens the same string lands on the plain span instead.",
    },
    {
      name: "…",
      type: "—",
      description:
        "No `onChange`, no `placeholder`, no `mode`. This is the read-only half of the pair: " +
        "`SmartValueParts` accepts a `placeholder` and a `mode`, `SmartValue` accepts neither " +
        "and owns its mode as state.",
    },
  ],
  [
    {
      name: "value",
      type: "string",
      description: SHARED_PROPS,
    },
    {
      name: "placeholder",
      type: "ReactNode",
      description:
        "What to render for an empty string. Only the parts component has it — `SmartValue` " +
        "prints an empty span and lets the page decide.",
    },
    {
      name: "variable",
      type: "SmartVariable",
      description:
        "One token, on the badge. `fullToken` is what the titles quote, `type` picks the VAR or " +
        "ENV prefix, and `secret` masks the value even when it resolved.",
    },
    {
      name: "mode",
      type: "SmartViewMode",
      default: '"token"',
      description:
        "The badge's own default is `token`, so a badge mounted on its own prints the name; " +
        "`SmartValue` hands it its state.",
    },
    {
      name: "flagMissing",
      type: "boolean",
      default: "true",
      description:
        "The same flag, one level down: an unknown token wears the dashed rim regardless of " +
        "which side is showing.",
    },
    {
      name: "…",
      type: "—",
      description:
        "Both types are the same object: `SmartValuePartsProps` is `Omit<SmartVariableBadgeProps, " +
        "\"variable\">` plus `value` and `placeholder`, which is why a page can spread one into " +
        "the other without translating.",
    },
  ],
  [
    {
      name: "id",
      type: "SmartVariableSource",
      description:
        "The group's name, which becomes the middle segment of every token drawn from it. An " +
        "open string now — it used to be one product's fixed taxonomy of three group names.",
    },
    {
      name: "label",
      type: "string",
      description: "The group's name in the picker. The badges do not print it; the tone does the telling.",
    },
    {
      name: "tone",
      type: "TrueColor",
      description:
        "The pill colour every badge from this group wears in token view, or `blue` when the " +
        "group omits it.",
    },
    {
      name: "icon",
      type: "string",
      description:
        "An icon registry name for the picker. `SmartValue` renders no icon, so it is invisible " +
        "here and only proves the shape is the picker's.",
    },
    {
      name: "variables",
      type: "SmartVariableDefinition[]",
      description:
        "What the group offers. A token is matched by key within the group named by its source " +
        "segment, exact first and then case-insensitively.",
    },
    {
      name: "emptyMessage",
      type: "string",
      description: "The picker's line for a group with nothing in it; unused by the read-only value.",
    },
    {
      name: "key",
      type: "string",
      description:
        "The definition's name — the third segment of its token, and what the value-mode label " +
        "and the runtime placeholder quote.",
    },
    {
      name: "label, description",
      type: "string",
      description:
        "For the picker. Neither reaches a badge: the pill prints the token's own name, not the " +
        "display name the app gave it.",
    },
    {
      name: "value, defaultValue",
      type: "string",
      description:
        "The value the default resolver reports, in that order. An empty string counts as no " +
        "value, which is the difference between amber and rose.",
    },
    {
      name: "type",
      type: "SmartVariableType",
      default: '"var"',
      description:
        "Whether the token reads `var` or `env`. It chooses the badge's prefix; it does not " +
        "choose the match, which is by group and key alone.",
    },
    {
      name: "secret",
      type: "boolean",
      description:
        "Masks a resolved value with six middle dots in value view — a display choice, not " +
        "a claim that the value is unknown. The mask is on the badge's face only: the title " +
        "is built from the resolution and quotes what it resolved to.",
    },
    {
      name: "runtime",
      type: "boolean",
      description:
        "Marks a value that only exists when the thing runs. The default resolver answers with " +
        "`[KEY]` and the `runtime` state, which the value view paints violet.",
    },
  ],
];
