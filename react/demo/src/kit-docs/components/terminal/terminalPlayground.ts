import type {
  PlaygroundCodeContext,
  PlaygroundConfig,
  PlaygroundField,
  PlaygroundState,
} from "../../shared/playground/schema";
import {
  OPTION_PRESETS,
  OPTIONS_IDS,
  SESSIONS,
  SESSIONS_IDS,
  THEME_PRESETS,
  THEME_IDS,
  sessionsOf,
  TRANSCRIPT_IDS,
  factsOf,
  optionsLabelOf,
  sessionsLabelOf,
  themeLabelOf,
  transcriptLabelOf,
  transcriptOf,
} from "./terminalFixture";
import type {
  OptionsId,
  SessionsId,
  ThemeId,
  TranscriptId,
} from "./terminalFixture";
import type { TerminalOptions, TerminalSession, TerminalTheme } from "@cjlapao/ui-kit";

/* ──────────────────────────────────────────────────────────────────────────────────
 * One config for the whole Terminal page. The controls, the preview and the Code view
 * all read these fields: a control cannot exist that the snippet does not know about,
 * and the snippet cannot print a prop the preview never received.
 *
 * Every `default` is the value the component ships with, read from the destructuring at
 * the top of react/src/components/Terminal/Terminal.tsx and TerminalTabs.tsx — `height`
 * 320 / 360, `padding` "sm", `variant` "outlined", `tone` "none", `readOnly` false,
 * `scheme` "auto", `addLabel` "New terminal", `closeLabel` "Close terminal" — or, for
 * the knobs neither component names, the default the Panel itself applies: `corner`
 * resolves to the container default "rounded-md", `specularMode` to "classic", and
 * `glassOpacity`/`vibrancy` to "frosted"/"medium".
 *
 * The props both components genuinely leave unset — `className`, `borderColor`,
 * `backgroundColor`, `maxWidth`, `emptyState` — open at the value that means "not
 * passed", so an untouched control prints no attribute. `ariaLabel` is the exception
 * twice over, and the two rows of the API table say why: the standalone card's group is
 * named "Terminal", the deck's strip is named "Terminal sessions", and those are
 * different props on different elements, so they are different fields.
 * ────────────────────────────────────────────────────────────────────────────── */

const option = (value: string, label?: string) => ({ value, label: label ?? value });

/** `SURFACE_VARIANTS` from common/theme/Theme.ts, in the kit's own order. */
const VARIANTS = [
  "none",
  "elevated",
  "outlined",
  "subtle",
  "tonal",
  "default",
  "glass",
  "simple",
  "liquid-glass",
];

/** The variants whose own fill is see-through, which is where the glass knobs land. */
const GLASS_VARIANTS = ["glass", "liquid-glass", "default"];

const TONES = ["none", "blue", "emerald", "amber", "rose", "violet", "teal", "slate"];

const CORNERS = [
  "auto",
  "none",
  "rounded",
  "rounded-sm",
  "rounded-md",
  "rounded-lg",
  "rounded-xl",
];

/**
 * `borderColor` and `backgroundColor` are `TrueColor`: a hue *name* from the kit's
 * 21-hue scale, never a CSS colour. A text box would invite `#334155`, which the type
 * has no room for and the card would silently ignore, so the control can only name a
 * hue — plus the one value that means "the tone already decided this".
 */
const HUES = [
  "neutral",
  "slate",
  "stone",
  "gray",
  "zinc",
  "red",
  "orange",
  "amber",
  "yellow",
  "lime",
  "green",
  "emerald",
  "teal",
  "cyan",
  "sky",
  "blue",
  "indigo",
  "violet",
  "purple",
  "fuchsia",
  "rose",
] as const;

const HUE_OPTIONS = [
  option("", "Let the tone decide"),
  ...HUES.map((hue) => option(hue)),
];

const PADDINGS = ["none", "xs", "sm", "md", "lg", "xl"];

/* ── Gates ─────────────────────────────────────────────────────────────────────── */

export const isDeck = (state: PlaygroundState): boolean => state.deck === "deck";

const isTerminal = (state: PlaygroundState): boolean => !isDeck(state);

const sessionIdOf = (state: PlaygroundState): SessionsId => {
  const id = String(state.sessions ?? "two") as SessionsId;
  return SESSIONS_IDS.includes(id) ? id : "two";
};

const transcriptIdOf = (state: PlaygroundState): TranscriptId => {
  const id = String(state.transcript ?? "build") as TranscriptId;
  return TRANSCRIPT_IDS.includes(id) ? id : "build";
};

const optionsIdOf = (state: PlaygroundState): OptionsId => {
  const id = String(state.optionsPreset ?? "kit") as OptionsId;
  return OPTIONS_IDS.includes(id) ? id : "kit";
};

const themeIdOf = (state: PlaygroundState): ThemeId => {
  const id = String(state.themePreset ?? "kit") as ThemeId;
  return THEME_IDS.includes(id) ? id : "kit";
};

const hasSessions = (state: PlaygroundState): boolean =>
  sessionsOf(sessionIdOf(state)).length > 0;

const hasSeveralSessions = (state: PlaygroundState): boolean =>
  sessionsOf(sessionIdOf(state)).length > 1;

/**
 * `backgroundColor` is a Panel prop with a catch the kit does not advertise: on the
 * default `outlined` card the ground comes from the surface variables the kit sets for
 * that variant, and the hue is ignored. Every other variant paints a fill of its own,
 * so the control only appears where moving it would actually be seen.
 */
const paintsItsOwnFill = (state: PlaygroundState): boolean =>
  String(state.variant ?? "outlined") !== "outlined";

const isGlass = (state: PlaygroundState): boolean =>
  GLASS_VARIANTS.includes(String(state.variant ?? "outlined"));

/* ── The fields ────────────────────────────────────────────────────────────────── */

export const TERMINAL_FIELDS: PlaygroundField[] = [
  /* --- which of the two components the page is showing ------------------------ */
  {
    kind: "choice",
    id: "deck",
    label: "Standalone card, or the deck of sessions",
    group: "deck",
    prop: null,
    default: "card",
    options: [
      option("card", "One terminal — <Terminal>"),
      option("deck", "A deck of sessions — <TerminalTabs>"),
    ],
    emit: () => null,
  },

  /* --- the session ------------------------------------------------------------ */
  {
    kind: "choice",
    id: "transcript",
    label: "What is written into the card first",
    group: "connection",
    prop: null,
    default: "build",
    when: isTerminal,
    options: TRANSCRIPT_IDS.map((id) => option(id, transcriptOf(id).label)),
    emit: (value) =>
      value === "none" ? null : `initialData={TRANSCRIPT}`,
  },
  {
    kind: "toggle",
    id: "readOnly",
    label: "Nothing can be typed into it",
    group: "connection",
    prop: "readOnly",
    default: false,
  },
  {
    kind: "number",
    id: "height",
    label: "How tall the card is",
    group: "connection",
    prop: "height",
    docDefault: 320,
    default: 320,
    min: 120,
    max: 640,
    step: 20,
    when: isTerminal,
  },
  {
    kind: "text",
    id: "ariaLabel",
    label: "What the viewport is named for a screen reader",
    group: "connection",
    prop: "ariaLabel",
    docDefault: "Terminal",
    default: "Terminal",
    when: isTerminal,
  },

  /* --- the deck --------------------------------------------------------------- */
  {
    kind: "choice",
    id: "sessions",
    label: "The sessions the page hands over",
    group: "deck",
    prop: null,
    default: "two",
    when: isDeck,
    alwaysEmit: true,
    options: SESSIONS_IDS.map((id) => option(id)),
    emit: () => "sessions={SESSIONS}",
  },
  {
    kind: "choice",
    id: "startAt",
    label: "Which session opens selected",
    group: "deck",
    prop: null,
    default: "first",
    when: (state) => isDeck(state) && hasSeveralSessions(state),
    options: [
      option("first", "The first in the list"),
      option("second", "The second"),
      option("last", "The last"),
    ],
    emit: (value, state) => {
      const ids = sessionsOf(sessionIdOf(state)).map((session) => session.id);
      if (ids.length < 2 || value === "first") return null;
      const id = value === "last" ? ids[ids.length - 1] : ids[1];
      return `defaultValue={"${id}"}`;
    },
  },
  {
    kind: "toggle",
    id: "addButton",
    label: "A button to start another session",
    group: "deck",
    prop: null,
    default: true,
    when: isDeck,
    emit: (value) => (value === true ? "onAdd={addSession}" : null),
  },
  {
    kind: "toggle",
    id: "closeButton",
    label: "A button to close each session",
    group: "deck",
    prop: null,
    default: true,
    when: isDeck,
    emit: (value) => (value === true ? "onClose={closeSession}" : null),
  },
  {
    kind: "text",
    id: "addLabel",
    label: "What that add button is named",
    group: "deck",
    prop: "addLabel",
    docDefault: "New terminal",
    default: "New terminal",
    when: (state) => isDeck(state) && state.addButton === true,
  },
  {
    kind: "text",
    id: "closeLabel",
    label: "What each close button is named",
    group: "deck",
    prop: "closeLabel",
    docDefault: "Close terminal",
    default: "Close terminal",
    when: (state) => isDeck(state) && state.closeButton === true,
  },
  {
    kind: "text",
    id: "emptyWords",
    label: "What the deck says with no sessions",
    group: "deck",
    prop: "emptyState",
    docDefault: "",
    default: "",
    when: (state) => isDeck(state) && !hasSessions(state),
  },
  {
    kind: "number",
    id: "deckHeight",
    label: "How tall the deck is",
    group: "deck",
    prop: "height",
    docDefault: 360,
    default: 360,
    min: 160,
    max: 720,
    step: 20,
    when: isDeck,
  },
  {
    kind: "text",
    id: "sessionsLabel",
    label: "What the row of tabs is named for a screen reader",
    group: "deck",
    prop: "ariaLabel",
    docDefault: "Terminal sessions",
    default: "Terminal sessions",
    when: isDeck,
  },

  /* --- the palette ------------------------------------------------------------ */
  {
    kind: "choice",
    id: "scheme",
    label: "The palette the whole surface follows",
    group: "scheme",
    prop: "scheme",
    docDefault: "auto",
    default: "auto",
    options: [
      option("auto", "Follow the page"),
      option("light", "Light, whatever the page is"),
      option("dark", "Dark, whatever the page is"),
    ],
  },
  {
    kind: "choice",
    id: "themePreset",
    label: "The ANSI palette on top of that",
    group: "scheme",
    prop: null,
    default: "kit",
    options: THEME_IDS.map((id) => option(id)),
    emit: (value) =>
      value === "kit" ? null : "terminalTheme={TERMINAL_THEME}",
  },

  /* --- the engine ------------------------------------------------------------- */
  {
    kind: "choice",
    id: "optionsPreset",
    label: "The terminal engine's own settings",
    group: "engine",
    prop: null,
    default: "kit",
    options: OPTIONS_IDS.map((id) => option(id)),
    emit: (value) => (value === "kit" ? null : "options={OPTIONS}"),
  },

  /* --- the card both of them wear --------------------------------------------- */
  {
    kind: "choice",
    id: "variant",
    label: "The surface the card wears",
    group: "surface",
    prop: "variant",
    docDefault: "outlined",
    default: "outlined",
    options: VARIANTS.map((value) => option(value)),
  },
  {
    kind: "choice",
    id: "tone",
    label: "Its hue",
    group: "surface",
    prop: "tone",
    docDefault: "none",
    default: "none",
    options: TONES.map((value) => option(value)),
  },
  {
    kind: "choice",
    id: "corner",
    label: "Its radius",
    group: "surface",
    prop: "corner",
    docDefault: "rounded-md",
    default: "rounded-md",
    options: CORNERS.map((value) => option(value)),
  },
  {
    kind: "choice",
    id: "padding",
    label: "Its inset — fewer columns as it grows",
    group: "surface",
    prop: "padding",
    docDefault: "sm",
    default: "sm",
    options: PADDINGS.map((value) => option(value)),
  },
  {
    kind: "toggle",
    id: "raisedSurface",
    label: "Kept readable inside another card",
    group: "surface",
    prop: "raisedSurface",
    default: false,
  },
  {
    kind: "choice",
    id: "glassOpacity",
    label: "How much of the page shows through",
    group: "surface",
    prop: "glassOpacity",
    docDefault: "frosted",
    default: "frosted",
    when: isGlass,
    options: [option("frosted"), option("light"), option("clear")],
  },
  {
    kind: "choice",
    id: "vibrancy",
    label: "How blurred that page is",
    group: "surface",
    prop: "vibrancy",
    docDefault: "medium",
    default: "medium",
    when: isGlass,
    options: [option("low"), option("medium"), option("high")],
  },
  {
    kind: "choice",
    id: "specularMode",
    label: "The rim light on the glass",
    group: "surface",
    prop: "specularMode",
    docDefault: "classic",
    default: "classic",
    when: isGlass,
    options: [option("none"), option("classic"), option("halo")],
  },
  {
    kind: "choice",
    id: "borderColor",
    label: "A hue for the card's edge",
    group: "surface",
    prop: "borderColor",
    docDefault: "",
    default: "",
    options: HUE_OPTIONS,
  },
  {
    kind: "choice",
    id: "backgroundColor",
    label: "A hue for the card's fill",
    group: "surface",
    prop: "backgroundColor",
    docDefault: "",
    default: "",
    options: HUE_OPTIONS,
    when: paintsItsOwnFill,
  },
  {
    kind: "text",
    id: "maxWidth",
    label: "A width the card never passes",
    group: "surface",
    prop: "maxWidth",
    docDefault: "",
    default: "",
  },
  {
    kind: "text",
    id: "className",
    label: "Classes added to the card",
    group: "surface",
    prop: "className",
    docDefault: "",
    default: "",
  },
];

/* ── Reading the config ────────────────────────────────────────────────────────── */

const byId = (id: string): PlaygroundField => {
  const field = TERMINAL_FIELDS.find((each) => each.id === id);
  if (!field) throw new Error(`terminal playground: no field "${id}"`);
  return field;
};

/** Is this field's control on screen for this state? */
export const shown = (id: string, state: PlaygroundState): boolean => {
  const field = byId(id);
  return field.when ? field.when(state) : true;
};

/** A field's value, or `undefined` when it still sits at the component's own default. */
export const valueOf = <T,>(id: string, state: PlaygroundState): T | undefined => {
  const field = byId(id);
  const value = state[id];
  if (value === undefined) return undefined;
  if (!field.alwaysEmit && value === (field.docDefault ?? field.default)) return undefined;
  return value as T;
};

export const fieldIdsOf = (group: string): string[] =>
  TERMINAL_FIELDS.filter((field) => field.group === group).map((field) => field.id);

/**
 * The fields the engine prints on its own. The transcript, the sessions and the two
 * engine presets write their own lines, because a literal is worth more than a name.
 */
const PLAIN = [
  byId("readOnly"),
  byId("scheme"),
  byId("height"),
  byId("deckHeight"),
  byId("ariaLabel"),
  byId("sessionsLabel"),
  byId("startAt"),
  byId("addLabel"),
  byId("closeLabel"),
  byId("emptyWords"),
  byId("variant"),
  byId("tone"),
  byId("corner"),
  byId("padding"),
  byId("raisedSurface"),
  byId("glassOpacity"),
  byId("vibrancy"),
  byId("specularMode"),
  byId("borderColor"),
  byId("backgroundColor"),
  byId("maxWidth"),
  byId("className"),
];

export const plainFieldIds = (): string[] => PLAIN.map((field) => field.id);

/**
 * The props the preview is handed for the plain controls: the same fields, the same
 * `when` gates and the same doc-default suppression the Code view applies, so the card
 * on screen and the snippet in the Code view cannot disagree about what is set.
 */
export const plainProps = (state: PlaygroundState): Record<string, unknown> => {
  const out: Record<string, unknown> = {};
  for (const field of PLAIN) {
    if (field.when && !field.when(state)) continue;
    const value = state[field.id];
    if (value === undefined) continue;
    if (!field.alwaysEmit && value === (field.docDefault ?? field.default)) continue;
    out[typeof field.prop === "string" ? field.prop : field.id] = value;
  }
  return out;
};

/** Every attribute name the Code view may print. Each one is a row of the API table. */
export const printedAttributes = (): string[] =>
  [
    "ariaLabel",
    "backgroundColor",
    "borderColor",
    "className",
    "addLabel",
    "closeLabel",
    "corner",
    "defaultValue",
    "emptyState",
    "glassOpacity",
    "height",
    "initialData",
    "maxWidth",
    "onAdd",
    "onClose",
    "options",
    "padding",
    "raisedSurface",
    "readOnly",
    "scheme",
    "sessions",
    "specularMode",
    "terminalTheme",
    "tone",
    "variant",
    "vibrancy",
  ].sort();

/* ── What the preview renders, from the same fields ────────────────────────────── */

export interface TerminalPreviewProps {
  /** The card's own props: the plain controls, their gates and doc-defaults included. */
  surface: Record<string, unknown>;
  /** Standalone card, or the deck. */
  deck: boolean;
  transcriptId: TranscriptId;
  sessionId: SessionsId;
  optionsId: OptionsId;
  themeId: ThemeId;
  /** What the standalone card is handed at mount, or `undefined` when nothing is. */
  initialData: string | Uint8Array | undefined;
  sessions: TerminalSession[];
  options: TerminalOptions | undefined;
  terminalTheme: TerminalTheme | undefined;
  /** Whether the whole card refuses keystrokes. */
  readOnly: boolean;
  /** Which session opens selected, or `undefined` for the list's own first. */
  defaultValue: string | undefined;
  add: boolean;
  close: boolean;
  /** How many of the sessions could be closed, for the stage's own report. */
  closable: number;
}

/** The one place the preview's props are assembled, so the Code view can be read against it. */
export const previewPropsOf = (state: PlaygroundState): TerminalPreviewProps => {
  const sessionSet = sessionIdOf(state);
  const list = sessionsOf(sessionSet);
  const ids = list.map((session) => session.id);
  const startAt = String(state.startAt ?? "first");
  const optionsId = optionsIdOf(state);
  const themeId = themeIdOf(state);
  return {
    surface: plainProps(state),
    deck: isDeck(state),
    transcriptId: transcriptIdOf(state),
    sessionId: sessionSet,
    optionsId,
    themeId,
    initialData: transcriptOf(transcriptIdOf(state)).text,
    sessions: list,
    options: OPTION_PRESETS[optionsId].value,
    terminalTheme: THEME_PRESETS[themeId].value,
    defaultValue:
      !isDeck(state) || list.length < 2 || startAt === "first"
        ? undefined
        : startAt === "last"
          ? ids[ids.length - 1]
          : ids[1],
    readOnly: state.readOnly === true,
    add: state.addButton === true,
    close: state.closeButton === true,
    closable: factsOf(sessionSet).closable,
  };
};

/* ── The snippet ───────────────────────────────────────────────────────────────── */

export const terminalCode = ({ state, h }: PlaygroundCodeContext): string => {
  const props = previewPropsOf(state);
  const attributes: string[] = [...h.props({ fields: PLAIN })];

  if (props.deck) {
    attributes.unshift("sessions={SESSIONS}");
    if (props.add) attributes.push("onAdd={addSession}");
    if (props.close) attributes.push("onClose={closeSession}");
  } else if (props.transcriptId !== "none") {
    attributes.unshift("initialData={TRANSCRIPT}");
  }
  if (props.optionsId !== "kit") attributes.push("options={OPTIONS}");
  if (props.themeId !== "kit") attributes.push("terminalTheme={TERMINAL_THEME}");

  const lines: string[] = [
    props.deck
      ? 'import { TerminalTabs } from "@cjlapao/ui-kit";'
      : 'import { Terminal } from "@cjlapao/ui-kit";',
  ];
  const typeImports: string[] = [];
  if (props.deck) typeImports.push("TerminalSession");
  if (props.themeId !== "kit") typeImports.push("TerminalTheme");
  if (typeImports.length > 0) {
    lines.push(
      `import type { ${typeImports.join(", ")} } from "@cjlapao/ui-kit";`,
    );
  }
  lines.push("");

  if (!props.deck && props.transcriptId !== "none") {
    lines.push(
      `// ${transcriptLabelOf(props.transcriptId)}`,
      `const TRANSCRIPT = ${h.lit(transcriptOf(props.transcriptId).text)};`,
      "",
    );
  }
  if (props.deck) {
    lines.push(
      `// ${sessionsLabelOf(props.sessionId)}`,
      `const SESSIONS: TerminalSession[] = ${h.lit(SESSIONS[props.sessionId].sessions)};`,
      "",
    );
  }
  if (props.optionsId !== "kit") {
    lines.push(
      `// ${optionsLabelOf(props.optionsId)}`,
      `const OPTIONS = ${h.lit(OPTION_PRESETS[props.optionsId].value ?? {})};`,
      "",
    );
  }
  if (props.themeId !== "kit") {
    lines.push(
      `// ${themeLabelOf(props.themeId)}`,
      `const TERMINAL_THEME: TerminalTheme = ${h.lit(THEME_PRESETS[props.themeId].value ?? {})};`,
      "",
    );
  }
  if (props.deck && (props.add || props.close)) {
    lines.push("// Yours: the deck only draws these buttons because the props exist.");
    if (props.add) {
      lines.push(
        "const addSession = () => {",
        "  // open a transport, then push a TerminalSession onto the list",
        "};",
      );
    }
    if (props.close) {
      lines.push(
        "const closeSession = (id: string) => {",
        "  // close that session's transport and drop it from the list",
        "};",
      );
    }
    lines.push("");
  }

  const body: string[] = [
    "return (",
    h.indent(h.element(props.deck ? "TerminalTabs" : "Terminal", attributes, 0), 2),
    ");",
  ];

  lines.push(
    `export default function ${props.deck ? "TerminalTabs" : "Terminal"}Demo() {`,
    h.indent(body.join("\n"), 2),
    "}",
    "",
  );

  return lines.join("\n");
};

export const terminalConfig: PlaygroundConfig = {
  groups: [
    { id: "deck", title: "One card, or a deck", defaultOpen: true },
    { id: "connection", title: "The session", defaultOpen: true },
    { id: "scheme", title: "The palette" },
    { id: "engine", title: "The terminal engine" },
    { id: "surface", title: "The card both of them wear" },
  ],
  fields: TERMINAL_FIELDS,
};
