import type {
  TerminalOptions,
  TerminalSession,
  TerminalTheme,
} from "@cjlapao/ui-kit";

/* ──────────────────────────────────────────────────────────────────────────────────
 * Everything the Terminal page renders that is not a prop, plus the DOM handles the
 * tests read. The two belong in one file because they are one claim: the transcript on
 * screen and the transcript in the Code view are the same string, from here.
 *
 * Nothing here is random. The transcripts were typed by hand, escape codes and all; the
 * session lists are written out. `Math.random()` in this file would paint pixels the
 * snippet cannot account for.
 * ────────────────────────────────────────────────────────────────────────────── */

export const STAGE_CLASS = "kit-docs-terminal-stage";
/** On the wrapper the stage puts around the card. */
export const ROOT_ATTR = "data-terminal-root";
export const REPORT_ATTR = "data-report";
export const CAPTION_ATTR = "data-stage-caption";
/** What the card's own surface says: scheme, height, corner, fill. */
export const SURFACE_REPORT = "surface";
/** What the tab strip says: how many, which is chosen, which are hidden. */
export const TABS_REPORT = "tabs";
/** What the viewports say: how many are mounted and what each is named. */
export const VIEWPORT_REPORT = "viewport";

/**
 * Every string below is something `react/src/components/Terminal/*` writes. The snippet
 * test greps the component for each one, so a selector that rots fails a test rather
 * than quietly passing on nothing.
 */
export const SELECTORS = {
  /** `Panel` renders a `<section>`; that is the card whose classes the surface knobs move. */
  card: "section",
  tab: 'button[role="tab"]',
  selectedTab: 'button[role="tab"][aria-selected="true"]',
  tabpanel: 'div[role="tabpanel"]',
  hiddenPanel: 'div[role="tabpanel"][hidden]',
  group: 'div[role="group"]',
  tabs: ".kit-terminal-tabs",
  close: "button.kit-terminal-tab-close",
  /** The div xterm mounts into, named by `ariaLabel` or by its session's label. */
  viewport: "div.kit-terminal-viewport",
  /** The one sentence `TerminalTabs` says when there are no sessions. */
  empty: 'div[class*="h-full items-center justify-center"]',
  /** The active session's `metadata`, in the header row beside the tabs. */
  metadata: 'span[class*="shrink-0"][class*="text-xs"]',
} as const;

/* ── Reading the card ──────────────────────────────────────────────────────────── */

const all = (from: Element, selector: string): HTMLElement[] =>
  Array.from(from.querySelectorAll<HTMLElement>(selector));

export const panelOf = (from: Element): HTMLElement | null =>
  from.querySelector<HTMLElement>(SELECTORS.card);
export const panelClass = (from: Element): string =>
  panelOf(from)?.getAttribute("class") ?? "";
export const panelStyle = (from: Element): string =>
  panelOf(from)?.getAttribute("style") ?? "";
export const schemeOf = (from: Element): string | null =>
  panelOf(from)?.getAttribute("data-color-scheme") ?? null;

export const tabsIn = (from: Element): HTMLButtonElement[] =>
  Array.from(from.querySelectorAll<HTMLButtonElement>(SELECTORS.tab));
export const tabLabels = (from: Element): string[] =>
  tabsIn(from).map((tab) => tab.textContent?.trim() ?? "");
export const selectedTabIn = (from: Element): HTMLElement | null =>
  from.querySelector<HTMLElement>(SELECTORS.selectedTab);
export const selectedLabel = (from: Element): string | null =>
  selectedTabIn(from)?.textContent?.trim() ?? null;
export const panelsIn = (from: Element): HTMLElement[] =>
  all(from, SELECTORS.tabpanel);
export const hiddenPanelsIn = (from: Element): HTMLElement[] =>
  all(from, SELECTORS.hiddenPanel);
/** The strip's own `role="group"`, which is the one that contains the tabs. */
export const tabGroupIn = (from: Element): HTMLElement | null =>
  all(from, SELECTORS.group).find((node) => node.querySelector(SELECTORS.tabs)) ??
  null;
export const closeButtonsIn = (from: Element): HTMLButtonElement[] =>
  Array.from(from.querySelectorAll<HTMLButtonElement>(SELECTORS.close));
export const closeLabelsIn = (from: Element): string[] =>
  closeButtonsIn(from).map((button) => button.getAttribute("aria-label") ?? "");
/** `IconButton` turns `srLabel` into `aria-label`, so the add button is named. */
export const addButtonIn = (from: Element, label: string): HTMLElement | null =>
  all(from, "button").find((node) => node.getAttribute("aria-label") === label) ??
  null;
export const viewportsIn = (from: Element): HTMLElement[] =>
  all(from, SELECTORS.viewport);
export const viewportLabelsIn = (from: Element): string[] =>
  viewportsIn(from).map((node) => node.getAttribute("aria-label") ?? "");
export const emptyOf = (from: Element): HTMLElement | null =>
  from.querySelector<HTMLElement>(SELECTORS.empty);
export const metadataOf = (from: Element): HTMLElement | null =>
  from.querySelector<HTMLElement>(SELECTORS.metadata);
export const buttonsIn = (from: Element): HTMLButtonElement[] =>
  Array.from(from.querySelectorAll<HTMLButtonElement>("button"));

/* ── The transcripts ───────────────────────────────────────────────────────────── */

export type TranscriptId = "build" | "deploy" | "install" | "test" | "none";

export interface Transcript {
  label: string;
  /** The how-was-this-made line the Code view prints above the literal. */
  note: string;
  /** What goes into `initialData`. `undefined` means the prop is not passed at all. */
  text?: string;
  /** How many lines the transcript is worth — what the stage's report says. */
  lines: number;
  /** The colours it paints with, in words, for the caption. */
  colours: string;
}

/** The escape byte, spelled as an escape so the file stays printable. */
const ESC = "\x1b";

export const TRANSCRIPTS: Record<TranscriptId, Transcript> = {
  build: {
    label: "A build that finished",
    note: "typed by hand for these docs; the escape codes are literal",
    lines: 5,
    colours: "cyan for the command, green for the passes, amber for the timing",
    text:
      `${ESC}[36m$ npm run build${ESC}[0m\r\n` +
      "\r\n" +
      `${ESC}[32m✓ TypeScript checked\r\n✓ Assets bundled${ESC}[0m\r\n` +
      `${ESC}[33mBuild completed in 1.24s${ESC}[0m\r\n`,
  },
  deploy: {
    label: "A deploy that asked a question",
    note: "typed by hand; the red line is an ANSI error, not a red card",
    lines: 6,
    colours: "bold for the prompt, red for the refused host, green for the two that went",
    text:
      `${ESC}[1mdeploy@prod ~${ESC}[0m$ ${ESC}[1;36mkubectl apply -f release.yaml${ESC}[0m\r\n` +
      `${ESC}[31merror: unable to recognize "release.yaml": connection refused${ESC}[0m\r\n` +
      `${ESC}[33mretrying in 2s…${ESC}[0m\r\n` +
      `${ESC}[32mdeployment.apps/api configured${ESC}[0m\r\n` +
      `${ESC}[32mdeployment.apps/worker configured${ESC}[0m\r\n` +
      `${ESC}[32m rollout complete in 11s${ESC}[0m\r\n`,
  },
  install: {
    label: "An install summary",
    note: "typed by hand; the box-drawing characters are text, not a border prop",
    lines: 5,
    colours: "magenta for the counts, cyan for the versions, brightBlack for the timings",
    text:
      `${ESC}[1mpnpm install${ESC}[0m\r\n` +
      `${ESC}[35mPackages: +24${ESC}[0m\r\n` +
      `${ESC}[36m+ @cjlapao/ui-kit 2.4.0\r\n+ tailwindcss 4.1.3${ESC}[0m\r\n` +
      `${ESC}[90mProgress: resolved 24, reused 24, downloaded 0${ESC}[0m\r\n` +
      `${ESC}[32mdone in 821ms${ESC}[0m\r\n`,
  },
  test: {
    label: "A test run with one failure",
    note: "typed by hand; the diff is coloured text, nothing else",
    lines: 7,
    colours: "green and red for the diff, amber for the summary, white for the pass",
    text:
      `${ESC}[1m✓ src/format.test.ts${ESC}[0m (4)\r\n` +
      `${ESC}[31m✗ src/parse.test.ts${ESC}[0m (6)\r\n` +
      `  ${ESC}[32m+ expected${ESC}[0m ${ESC}[31m- actual${ESC}[0m\r\n` +
      `  ${ESC}[31m-{"ok": false}${ESC}[0m\r\n` +
      `  ${ESC}[32m+{"ok": true}${ESC}[0m\r\n` +
      `${ESC}[33mTests 10 passed, 1 failed${ESC}[0m\r\n` +
      `${ESC}[90mDuration 1.02s${ESC}[0m\r\n`,
  },
  none: {
    label: "Nothing written yet",
    note: "no initialData at all — the viewport is empty until something streams in",
    lines: 0,
    colours: "nothing: an empty viewport is the point",
  },
};

export const TRANSCRIPT_IDS = Object.keys(TRANSCRIPTS) as TranscriptId[];

export const transcriptOf = (id: TranscriptId): Transcript => TRANSCRIPTS[id];

/* ── The sessions ──────────────────────────────────────────────────────────────── */

export type SessionsId = "two" | "three" | "locked" | "single" | "none";

export interface SessionSet {
  label: string;
  note: string;
  sessions: TerminalSession[];
}

export const SESSIONS: Record<SessionsId, SessionSet> = {
  two: {
    label: "Two shells",
    note: "written out for these docs; each keeps its own buffer and connection",
    sessions: [
      { id: "shell", label: "shell — ~/code/ui-kit", initialData: TRANSCRIPTS.build.text },
      { id: "logs", label: "logs — api", initialData: TRANSCRIPTS.deploy.text },
    ],
  },
  three: {
    label: "Three, one of them read-only",
    note: "the third session passes readOnly, so its keystrokes never reach onData",
    sessions: [
      { id: "shell", label: "shell — ~/code/ui-kit", initialData: TRANSCRIPTS.build.text, metadata: "zsh" },
      { id: "install", label: "pnpm install", initialData: TRANSCRIPTS.install.text },
      {
        id: "ci",
        label: "ci — watch",
        initialData: TRANSCRIPTS.test.text,
        readOnly: true,
        metadata: "read-only",
      },
    ],
  },
  locked: {
    label: "Two, one you cannot close",
    note: "closable: false on the first session, so its tab has no close button",
    sessions: [
      {
        id: "shell",
        label: "shell — pinned",
        closable: false,
        initialData: TRANSCRIPTS.build.text,
      },
      { id: "logs", label: "logs — api", initialData: TRANSCRIPTS.deploy.text },
    ],
  },
  single: {
    label: "One session",
    note: "a strip of one tab is still a strip: the tab is selected and nothing wraps",
    sessions: [
      { id: "shell", label: "shell — ~/code/ui-kit", initialData: TRANSCRIPTS.build.text },
    ],
  },
  none: {
    label: "No sessions",
    note: "an empty array, which is what the empty-state sentence is for",
    sessions: [],
  },
};

export const SESSIONS_IDS = Object.keys(SESSIONS) as SessionsId[];
export const sessionsOf = (id: SessionsId): TerminalSession[] => SESSIONS[id].sessions;

/** Session ids in order, for the "start at" control and the stage's report. */
export const sessionIdsOf = (id: SessionsId): string[] =>
  sessionsOf(id).map((session) => session.id);

export interface SessionFacts {
  sessions: number;
  closable: number;
  readOnly: number;
  withMetadata: number;
  withInitialData: number;
  /** Ids of the sessions that carry a piece of metadata, for the caption. */
  metadataIds: string[];
}

export const factsOf = (id: SessionsId): SessionFacts => {
  const list = sessionsOf(id);
  return {
    sessions: list.length,
    closable: list.filter((session) => session.closable !== false).length,
    readOnly: list.filter((session) => session.readOnly).length,
    withMetadata: list.filter((session) => session.metadata != null).length,
    withInitialData: list.filter((session) => session.initialData !== undefined).length,
    metadataIds: list.filter((session) => session.metadata != null).map((s) => s.id),
  };
};

/* ── The xterm knobs ───────────────────────────────────────────────────────────── */

export type OptionsId = "kit" | "large" | "compact" | "wide";

export interface OptionsPreset {
  label: string;
  note: string;
  value?: TerminalOptions;
  /** What to look for in the report once this preset is chosen. */
  says: string;
}

/**
 * `options` is `ITerminalOptions` minus the four keys the kit owns — `theme`,
 * `allowTransparency`, `disableStdin` and `cols`/`rows` — so nothing here may set them.
 */
export const OPTION_PRESETS: Record<OptionsId, OptionsPreset> = {
  kit: {
    label: "The kit's own defaults",
    note: "nothing passed: 14px monospace, blinking cursor, 5000 lines of scrollback, screen-reader mode on",
    says: "14px, cursor blinking, scrollback 5000, screenReaderMode on",
  },
  large: {
    label: "Bigger text",
    note: "fontSize only; the family, the cursor and the scrollback stay the kit's",
    value: { fontSize: 18 },
    says: "18px on top of the kit's own family and cursor",
  },
  compact: {
    label: "Compact log",
    note: "a dense scrollback: 12px, no cursor blink, 200 lines of history",
    value: { fontSize: 12, cursorBlink: false, scrollback: 200 },
    says: "12px, no blink, 200 lines behind",
  },
  wide: {
    label: "Airy lines",
    note: "line height and letter spacing, which xterm applies to its own grid",
    value: { lineHeight: 1.6, letterSpacing: 1 },
    says: "roomier rows on the kit's 14px",
  },
};

export const OPTIONS_IDS = Object.keys(OPTION_PRESETS) as OptionsId[];

export type ThemeId = "kit" | "night" | "paper";

export interface ThemePreset {
  label: string;
  note: string;
  value?: TerminalTheme;
  says: string;
}

/**
 * `terminalTheme` overrides individual ANSI colours. It is merged *over* the scheme's
 * palette, so a preset that names only a few keys leaves the rest of the scheme in
 * place — which is exactly what the preview test checks.
 */
export const THEME_PRESETS: Record<ThemeId, ThemePreset> = {
  kit: {
    label: "The scheme's own palette",
    note: "nothing passed: the light or dark palette the component ships, picked by scheme",
    says: "the scheme's palette, unmixed",
  },
  night: {
    label: "A night bench",
    note: "three keys only — the rest of the dark palette stays the kit's",
    value: { background: "#0a0f14", green: "#00ff9c", red: "#ff5555" },
    says: "a near-black fill and a green that is not the kit's",
  },
  paper: {
    label: "A paper bench",
    note: "foreground and cursor, on a fill of the caller's own",
    value: { foreground: "#1f2937", cursor: "#b45309", background: "#fdf6e3" },
    says: "a warm fill and an amber cursor",
  },
};

export const THEME_IDS = Object.keys(THEME_PRESETS) as ThemeId[];

/* ── The `// label — note` lines the Code view prints above each literal ───────── */

export const transcriptLabelOf = (id: TranscriptId): string =>
  `${TRANSCRIPTS[id].label} — ${TRANSCRIPTS[id].note}`;
export const sessionsLabelOf = (id: SessionsId): string =>
  `${SESSIONS[id].label} — ${SESSIONS[id].note}`;
export const optionsLabelOf = (id: OptionsId): string =>
  `${OPTION_PRESETS[id].label} — ${OPTION_PRESETS[id].note}`;
export const themeLabelOf = (id: ThemeId): string =>
  `${THEME_PRESETS[id].label} — ${THEME_PRESETS[id].note}`;

/* ── The API tables ──────────────────────────────────────────────────────────── */

export type PropRow = {
  name: string;
  type: string;
  required?: boolean;
  default?: string;
  description: string;
};

/** The standalone card: the connection, and the box it sits in. */
export const TERMINAL_PROPS: PropRow[] = [
  { name: "initialData", type: "string | Uint8Array", description: "Written once, when the engine finishes mounting. Everything after that streams through the handle. Re-rendering with a different string changes nothing on screen — the value is captured in a ref the first time, which is what stops a banner replaying itself." },
  { name: "readOnly", type: "boolean", default: "false", description: "Not a disabled style: it becomes xterm's own `disableStdin`, so the viewport still takes focus and still paints a cursor, but keystrokes never reach `onData`. It is applied after the `options` spread, so a caller cannot unlock it from there." },
  { name: "scheme", type: '"auto" | "light" | "dark"', default: '"auto"', description: "The palette for the whole surface — tabs, controls and ANSI colours together. `auto` follows the page and sets nothing but `data-color-scheme`. `light` and `dark` pin this card alone: the CSS `color-scheme` is set, and `dark` adds the `dark` class so Tailwind's dark tokens come with it." },
  { name: "terminalTheme", type: "TerminalTheme", description: "Individual ANSI colours, plus `foreground`, `cursor` and `selectionBackground`. Merged over the scheme's palette, so `{ green: \"#00ff9c\" }` changes green and leaves the other fifteen alone. Both palettes ship `background: \"#00000000\"`: the card behind shows through, so a fill here is a decision." },
  { name: "options", type: "TerminalOptions", description: "Everything else xterm takes, spread after the kit's own `fontFamily`, `fontSize: 14`, `cursorBlink`, `screenReaderMode: true` and `scrollback: 5000` — so `{ fontSize: 18 }` keeps the monospace stack and the rest. Four keys are not in the type: `theme` (it is `terminalTheme` plus `scheme`), `allowTransparency` (forced true at construction), `disableStdin` (it is `readOnly`) and `cols`/`rows` (the fit addon measures them)." },
  { name: "onData", type: "(data: string) => void", description: "Every byte the user types, as xterm decoded it — the `\r` of Enter and the escape sequences of the arrows included. No local echo is added: what the user sees is what your transport writes back, which is the only way a PTY and this card can agree on one buffer." },
  { name: "onResize", type: "(size: { cols: number; rows: number }) => void", description: "Fires once the fit addon has measured the box and changed the grid. Send the same numbers down the wire — `stty rows C cols` on a real PTY — or the remote program wraps at a width the card is not drawing." },
  { name: "onReady", type: "(terminal: TerminalHandle) => void", description: "Called once the engine has mounted, with the handle. This is where an incoming socket attaches; bytes that arrived earlier went into a queue the viewport flushes in mount order, so nothing between here and there is lost." },
  { name: "onError", type: "(error: Error) => void", description: "The one place a failed engine load surfaces. xterm is imported dynamically, so on a server, behind a blocked CDN or under a CSP that refuses it, the card still renders — Panel, header, empty viewport — and this is how you find out." },
  { name: "onDispose", type: "() => void", description: "Called on unmount only if the session initialized. A card that never got its engine never calls it, so closing a socket here cannot strand a half-open transport." },
  { name: "ariaLabel", type: "string", default: '"Terminal"', description: "Names the viewport's `role=\"group\"` — the one thing in the standalone card a screen reader can announce. Leaving it out means every terminal on the page is called Terminal." },
  { name: "ref", type: "Ref<TerminalHandle>", description: "The same handle `onReady` hands over, for a card that mounts before the socket does. Everything after mount goes through it — the props are only ever read once." },
  { name: "height", type: "number | string", default: "320", description: "Set on the card, not on the grid: the fit addon works out how many rows fit and says so through `onResize`. A number is pixels; \"100%\" works only inside a parent with a defined height, because xterm cannot fill a box its ancestor never sized." },
];

/** The deck. Everything above, plus the tab strip and its ownership of the sessions. */
export const TERMINAL_TABS_PROPS: PropRow[] = [
  { name: "sessions", type: "TerminalSession[]", required: true, description: "The whole component: one entry per tab. Every session stays mounted, selected or not — the inactive ones are `hidden`, not unmounted — so a background shell keeps its buffer and its connection, and clicking back shows what left." },
  { name: "value", type: "string", description: "Controlled selection. While set, the component never picks a tab itself, and an id that is not in `sessions` falls back to the first one rather than rendering nothing." },
  { name: "defaultValue", type: "string", description: "Which tab opens, uncontrolled. Unset, the first session is chosen — the order of the list is the order you get to choose." },
  { name: "onValueChange", type: "(id: string) => void", description: "Fires on a click on a tab and on the arrow keys the tab list answers, always with the session id rather than the tab's internal key." },
  { name: "onAdd", type: "() => void", description: "Passing it is what puts the New terminal button in the header. There is no default behaviour: the component has no idea what a new session is, and a button that did nothing would be worse than no button." },
  { name: "onClose", type: "(id: string) => void", description: "Passing it puts a close button on every tab whose session does not say `closable: false`. Clicking it calls `onClose` and not `onValueChange` — closing a background tab should not drag the reader there." },
  { name: "onData", type: "(sessionId: string, data: string) => void", description: "The same bytes as the standalone card with the id first — the one argument that lets a single handler route input to the right PTY." },
  { name: "onResize", type: "(sessionId: string, size: { cols: number; rows: number }) => void", description: "Fires per session. Inactive sessions are told they are inactive, so they do not refit while hidden: a tab that was never measured cannot report a size." },
  { name: "onReady", type: "(sessionId: string, terminal: TerminalHandle) => void", description: "Per session, as its engine mounts — not all at the same moment, since each viewport initializes on its own effect." },
  { name: "onError", type: "(sessionId: string, error: Error) => void", description: "One session's engine failing is that session's news alone." },
  { name: "onDispose", type: "(sessionId: string) => void", description: "Per session, when a session that had initialized leaves the list. Dropping the last item from `sessions` is a real teardown: this is where a socket closes." },
  { name: "readOnly", type: "boolean", default: "false", description: "The floor for every session. A session's own `readOnly` wins when it has one; this is what you set when the whole deck is an output pane." },
  { name: "scheme", type: '"auto" | "light" | "dark"', default: '"auto"', description: "Shared by all the sessions and the strip above them. One value for the deck — two tabs disagreeing about the palette is a bug, not a design." },
  { name: "terminalTheme", type: "TerminalTheme", description: "One palette for the deck, passed down to every viewport." },
  { name: "options", type: "TerminalOptions", description: "One options object for every session, so a deck cannot end up with two tabs at two font sizes — different grids per tab is what a broken fit looks like." },
  { name: "ariaLabel", type: "string", default: '"Terminal sessions"', description: "Names the `role=\"group\"` around the tab strip — not the viewports, which take each session's `label` as their own name. Two groups, two names." },
  { name: "height", type: "number | string", default: "360", description: "The whole deck, strip included, so the grid gets what is left after the tabs have taken their row. Forty pixels more than the standalone card, because a strip eats about that much." },
  { name: "addLabel", type: "string", default: '"New terminal"', description: "The add button's accessible name and its tooltip. The only English in this part of the component a prop can change, and a string rather than an element on purpose: a button needs a name, not a node." },
  { name: "closeLabel", type: "string", default: '"Close terminal"', description: "Prefix for each close button's name, which becomes \"Close terminal: shell — ~/code/ui-kit\". The session's label is appended by the component, because a row of buttons all named Close terminal tells a screen reader nothing about which one it is on." },
  { name: "emptyState", type: "React.ReactNode", default: '"No terminal sessions"', description: "Shown when `sessions` is empty — still inside the card, still under the header row, so the add button stays reachable. An empty deck with no way to make a session is a dead end." },
  { name: "ref", type: "Ref<TerminalTabsHandle>", description: "One method: `getSession(id)` returns that session's handle, or `undefined` while its engine is still loading. Every session is mounted, so a background tab has a handle too — writing to it is how a build that finished in another tab says so without being opened." },
];

/** The card both of them wear: the `TerminalSurfaceProps` the two share. */
export const TERMINAL_SURFACE_PROPS: PropRow[] = [
  { name: "variant", type: "PanelVariant", default: '"outlined"', description: "The surface, straight from Panel. Both components default to `outlined` rather than the Panel's own `elevated`: a terminal is content on a page, and a shadow under a block of monospace reads as a bug in the font." },
  { name: "tone", type: "SurfaceTone", default: '"none"', description: "The card's hue. In TerminalTabs it does one more thing: it becomes `--terminal-tab-color`, `--terminal-tab-text` and `--terminal-tab-text-dark` on the card, which is how the selected tab, its underline and both icon buttons follow the hue the card follows. `none` is not 'no colour' — those three properties are set either way, to the neutral greys — it is 'no hue'." },
  { name: "corner", type: "PanelCorner", default: '"rounded-md" — the container default', description: "Neither component picks one, so the container default applies. The token is not the Tailwind class: the container default `rounded-md` draws a 1rem `rounded-2xl`, which is why naming a radius can make the card squarer rather than rounder. It is the card's radius, not the grid's — xterm draws its own square rows inside it." },
  { name: "padding", type: "PanelPadding", default: '"sm"', description: "Both default to `sm`, not the Panel's own padding. Padding is not cosmetic here — the fit addon measures the box it is given, so a bigger pad is fewer columns, and `onResize` will say so." },
  { name: "glassOpacity", type: "GlassOpacity", default: '"frosted"', description: "Only visible on the variants you can see through, where the page behind is what the text is sitting on." },
  { name: "vibrancy", type: "GlassVibrancy", default: '"medium"', description: "How much the backdrop is blurred under the glass. Under 14px monospace that is a readability decision, not a decoration." },
  { name: "specularMode", type: "PanelSpecularMode", default: '"classic" — what the Panel applies when unset', description: "The rim light on a glass card. Nothing to see on an opaque variant." },
  { name: "raisedSurface", type: "boolean", default: "false", description: "Forces the first nested-panels step — a tinted card on a background of its own colour — which is how a terminal inside another card stays readable as a separate thing." },
  { name: "borderColor", type: "TrueColor", description: "A hue *name* from the kit's 21-hue scale — `'slate'`, never `'#334155'` — drawn as the card's border in place of the tone's own. For a card on a coloured page where the tone's hairline disappears into it." },
  { name: "backgroundColor", type: "TrueColor", description: "The hue the card is filled with, again a name from that scale. Both terminal palettes paint their own background transparent, so this is the ground the text actually sits on — and `'neutral'` is the value that paints a card which had gone invisible. It bites on every variant except the default `outlined` one, whose ground comes from that variant's own surface variables." },
  { name: "maxWidth", type: "string", description: "A width cap on the card. Fewer columns follow from it, so a line that wraps at 80 characters wrapped at a width you chose." },
  { name: "className", type: "string", description: "Merged onto the card, and — with `scheme=\"dark\"` — sits beside the `dark` class the component adds itself." },
  { name: "style", type: "CSSProperties", description: "Spread after the component's own `height` and `color-scheme`, so a style here wins. In TerminalTabs it also lands after the three tab-colour custom properties, which means you may retint the strip yourself." },
];

/** What the ref hands back — the only way into a running session. */
export const TERMINAL_HANDLE_PROPS: PropRow[] = [
  { name: "write(data)", type: "(data: string | Uint8Array) => void", description: "The way in for everything after mount. Bytes written before the engine has mounted are queued and flushed in order, so a socket that opens early loses nothing." },
  { name: "writeln(data)", type: "(data: string | Uint8Array) => void", description: "The same, with a line ending appended by xterm." },
  { name: "clear()", type: "() => void", description: "Clears the visible grid and the queue. History above it stays — that is what the scrollback is for." },
  { name: "reset()", type: "() => void", description: "Full reset: buffer, queue and escape state. After a transport that wrote half an escape sequence, this is the only thing that makes the next write trustworthy." },
  { name: "focus()", type: "() => void", description: "Moves focus into the terminal's own input. Without it the card is a tab stop the reader has to find; with it, \"focus the console\" is one call." },
  { name: "fit()", type: "() => void", description: "Re-measures and re-grids. The component already calls it from a resize observer and the window's own; this is for the layout that changed without either firing — a drawer opening, a column animating open." },
];

/** One tab. */
export const TERMINAL_SESSION_PROPS: PropRow[] = [
  { name: "id", type: "string", required: true, description: "The key for everything: the tab's selection, the argument to `onClose`, the handle in `getSession(id)` and the first argument of every session callback. It must be stable — a re-keyed session is a new session, engine and all." },
  { name: "label", type: "string", required: true, description: "The tab's text, the accessible name of its viewport and the tail of its close button's name. One string does all three, which is why a label like `shell — ~/code/ui-kit` is worth the characters." },
  { name: "icon", type: "string | React.ReactElement", description: "Ahead of the label in the tab. An icon with no label is a guess." },
  { name: "metadata", type: "React.ReactNode", description: "Small print in the header row, beside the tabs, for the active session only — a port, a branch, a status — readable without opening the tab." },
  { name: "initialData", type: "string | Uint8Array", description: "The session's opening banner, written once at mount. Not a replay: drop a session and add it back and it writes again, because that is a new session." },
  { name: "readOnly", type: "boolean", description: "Overrides the deck's `readOnly` for one tab, so a deck can mix a shell you type in with a log you cannot." },
  { name: "closable", type: "boolean", default: "true when `onClose` is passed", description: "`false` leaves no close button on that tab at all — the only way to keep a session the deck cannot lose." },
];
