import { useEffect, useRef, useState } from "react";
import { Terminal, TerminalTabs } from "@cjlapao/ui-kit";
import { Playground, usePlayground } from "../../shared/playground";
import type { PlaygroundPreviewProps, PlaygroundState } from "../../shared/playground/schema";
import {
  previewPropsOf,
  terminalCode,
  terminalConfig,
} from "./terminalPlayground";
import {
  CAPTION_ATTR,
  REPORT_ATTR,
  ROOT_ATTR,
  STAGE_CLASS,
  SURFACE_REPORT,
  TABS_REPORT,
  VIEWPORT_REPORT,
  addButtonIn,
  closeLabelsIn,
  emptyOf,
  hiddenPanelsIn,
  metadataOf,
  panelClass,
  panelOf,
  panelsIn,
  schemeOf,
  selectedLabel,
  tabGroupIn,
  tabsIn,
  viewportsIn,
  viewportLabelsIn,
} from "./terminalFixture";

/* ──────────────────────────────────────────────────────────────────────────────────
 * The live card, and the three hidden lines beside it that say what it is actually
 * doing. Everything a test claims about this stage is read back out of the DOM the
 * browser has, which is the only version of the claim worth making.
 *
 * What the stage passes beyond the config's props is docs scaffolding, not a prop the
 * reader must set: `onData`, `onReady` and `onError` exist here so the report lines can
 * say what the engine answered. They are documented props, and they are not printed —
 * the Code view prints the card the reader asked for.
 * ────────────────────────────────────────────────────────────────────────────── */

interface Seen {
  /** `data-color-scheme` on the card. */
  scheme: string;
  /** The inline height, as the card received it. */
  height: string;
  /** The CSS `color-scheme`, which only the two pinned schemes set. */
  colorScheme: string;
  /** Whether the component added its own `dark` class. */
  dark: boolean;
  variant: string;
  tone: string;
  /** Classes worth naming in the report, in the order the card wears them. */
  marks: string[];
  /** The three tab-colour custom properties, when the deck set them. */
  tabColour: string;
  /** The class painting the hairline, before and after `borderColor`. */
  edge: string;
  /** Whatever class ends up painting the ground the text sits on. */
  fill: string;
}

const MARKS = [
  "backdrop-blur",
  "bg-white/40",
  "shadow-xl",
  "ring-1",
  "p-4",
  "p-6",
  "rounded-3xl",
  "rounded-2xl",
  "rounded-lg",
  "rounded-none",
];

const seenOf = (root: HTMLElement): Seen => {
  const card = panelOf(root);
  const style = card?.getAttribute("style") ?? "";
  const classes = panelClass(root);
  return {
    scheme: schemeOf(root) ?? "none",
    height: /height:\s*([^;]+)/.exec(style)?.[1]?.trim() ?? "unset",
    colorScheme: /color-scheme:\s*([^;]+)/.exec(style)?.[1]?.trim() ?? "unset",
    dark: (classes ?? "").split(/\s+/).includes("dark"),
    variant: card?.getAttribute("data-variant") ?? "none",
    tone: card?.getAttribute("data-tone") ?? "none",
    marks: MARKS.filter((mark) => classes.includes(mark)),
    /** The class painting the hairline: `border-neutral-200` until `borderColor` says otherwise. */
    edge:
      classes
        .split(/\s+/)
        .find((name) => /^border-[a-z]/.test(name) && !name.startsWith("border-x")) ?? "none",
    /** Whatever paints the ground the text sits on, once Panel has decided. */
    fill:
      /\s(?:bg-\S+|\[--ui-surface-color:[^\s]+\])/.exec(` ${classes}`)?.[0]?.trim() ??
      "nothing of its own",
    tabColour: /--terminal-tab-color:\s*([^;]+)/.exec(style)?.[1]?.trim() ?? "unset",
  };
};

/* ── The captions, one per kind of card ────────────────────────────────────────── */

const captionFor = (state: PlaygroundState, root: HTMLElement): string => {
  const props = previewPropsOf(state);
  const seen = seenOf(root);
  const tabs = tabsIn(root);

  if (props.deck && props.sessions.length === 0) {
    const words = String(state.emptyWords ?? "").trim();
    return words.length > 0
      ? `No sessions were handed over, so the deck says the sentence it was given — “${words}” — under a header row that still holds the button to make one, because an empty deck with no way out is a dead end.`
      : "No sessions were handed over, so the deck says its own English — “No terminal sessions” — under a header row that still holds the button to make one, because an empty deck with no way out is a dead end.";
  }
  if (props.readOnly === true) {
    return "Nothing typed reaches onData: this is xterm's own disableStdin, not a greyed-out box — the viewport still takes focus and still paints a cursor, it just never answers.";
  }
  if (String(state.scheme ?? "auto") === "dark") {
    return "Dark pins this card alone, and the dark class came with it: the card, the strip and the ANSI palette all moved together, whatever the page around them is doing.";
  }
  if (String(state.scheme ?? "auto") === "light") {
    return "Light pins this card alone without touching the page: the CSS color-scheme is set here, and nothing else about the card's palette is dark.";
  }
  if (seen.variant === "glass" || seen.variant === "liquid-glass" || seen.variant === "default") {
    return `On a variant you can see through, the page behind is what the monospace sits on — the blur and the fill are readability settings here, not decoration.`;
  }
  if (String(state.tone ?? "none") !== "none") {
    return `The hue went to the card and, in the deck, to three custom properties on it — the selected tab, its underline and both icon buttons follow the tone the card follows, which is the only reason they match at all.`;
  }
  if (props.optionsId !== "kit") {
    return "The engine kept the kit's own family, cursor and scrollback and took only what this card asked for, which is what the spread order buys.";
  }
  if (tabs.length > 1) {
    return `${tabs.length} sessions are mounted, selected or not: the ${tabs.length - 1} that are not are hidden rather than unmounted, so a background shell keeps its buffer and its connection.`;
  }
  if (viewportsIn(root).length === 0) {
    return "The engine has not mounted yet — the card, its header and an empty viewport are what renders while it loads, and onError is where a refused load would be reported.";
  }
  return "Keystrokes belong to the terminal engine from the moment it mounts: the kit reads no keys of its own here, adds no local echo, and the only tab stops outside the grid are the buttons in the header row.";
};

const hintFor = (state: PlaygroundState): string => {
  const props = previewPropsOf(state);
  if (props.deck && props.sessions.length === 0) {
    return "With no sessions the deck keeps its card, its header row and its add button, and says one sentence of its own — the only English in this component that a prop can change without renaming a button.";
  }
  if (props.deck) {
    return "Every session stays mounted whether it is selected or not — hidden, not unmounted — which is why a background shell keeps its buffer, its cursor and its connection, and why onResize never fires for a tab nobody is looking at.";
  }
  if (props.readOnly === true) {
    return "readOnly is xterm's own disableStdin: the box still takes focus and still blinks a cursor, so it reads as a live terminal that happens not to answer, which is what a log pane is.";
  }
  if (props.transcriptId === "none") {
    return "Nothing was handed over, so the viewport is empty until a transport writes into it — initialData is only ever the first thing, and everything after it comes through the handle.";
  }
  if (props.optionsId !== "kit") {
    return "The kit always sets the monospace family, a 14px grid, a blinking cursor, 5000 lines of scrollback and screenReaderMode; options is spread after them, so it can move any one and leave the rest.";
  }
  if (String(state.themePreset ?? "kit") !== "kit") {
    return "The palette is merged over the scheme's own, not instead of it: name three colours and the other fifteen stay the kit's, which is how a caller restyles a terminal without owning a theme.";
  }
  return "Scheme is the only knob that changes what the terminal itself looks like — the tabs, the controls and the sixteen ANSI colours all move together, and dark brings the dark class with it.";
};

/* ── The stage ─────────────────────────────────────────────────────────────────── */

function Stage({ state }: PlaygroundPreviewProps) {
  const props = previewPropsOf(state);
  const root = useRef<HTMLDivElement>(null);
  const watched = useRef<HTMLDivElement>(null);
  const surfaceRef = useRef<HTMLSpanElement>(null);
  const tabsRef = useRef<HTMLSpanElement>(null);
  const viewportRef = useRef<HTMLSpanElement>(null);
  const captionRef = useRef<HTMLParagraphElement>(null);
  const [input, setInput] = useState<{ from: string; bytes: string } | null>(null);
  const [size, setSize] = useState<{ from: string; cols: number; rows: number } | null>(null);
  const [ready, setReady] = useState(0);
  const [failure, setFailure] = useState<string | null>(null);
  const write = useRef<() => void>(() => undefined);

  const record = (from: string, bytes: string) => {
    setInput({ from, bytes: bytes.replace(/\r/g, "\\r").replace(/\x1b/g, "^") });
  };

  write.current = () => {
    const node = root.current;
    if (!node) return;
    const seen = seenOf(node);
    const tabs = tabsIn(node);
    const panels = panelsIn(node);
    const hidden = hiddenPanelsIn(node);
    const closeLabels = closeLabelsIn(node);
    const group = tabGroupIn(node);
    const add = addButtonIn(node, String(state.addLabel ?? "New terminal"));
    const meta = metadataOf(node);
    const empty = emptyOf(node);

    if (surfaceRef.current) {
      surfaceRef.current.textContent = [
        `scheme ${seen.scheme}`,
        `height ${seen.height}`,
        `color-scheme ${seen.colorScheme}`,
        `dark ${seen.dark ? "on the card" : "absent"}`,
        `variant ${seen.variant}`,
        `tone ${seen.tone}`,
        `edge ${seen.edge}`,
        `fill ${seen.fill}`,
        seen.tabColour === "unset"
          ? "no tab colour at all"
          : `tab colour ${seen.tabColour}`,
        seen.marks.length > 0 ? `wearing ${seen.marks.join(" ")}` : "no marks",
      ].join(" · ");
    }
    if (tabsRef.current) {
      const bits: string[] = [];
      if (props.deck) {
        bits.push(`${tabs.length} tabs`);
        bits.push(`${selectedLabel(node) ?? "none"} selected`);
        bits.push(`${hidden.length} of ${panels.length} panels hidden`);
        bits.push(
          closeLabels.length > 0
            ? `${closeLabels.length} close buttons (${closeLabels[0]}${closeLabels.length > 1 ? ", …" : ""})`
            : "no close button anywhere",
        );
        bits.push(add ? "an add button named the card was told" : "no add button");
        bits.push(meta ? `metadata reads “${meta.textContent ?? ""}”` : "no metadata");
        bits.push(
          group ? `strip named “${group.getAttribute("aria-label") ?? ""}”` : "no strip group",
        );
      } else {
        bits.push("no strip — this is the standalone card");
      }
      if (empty) bits.push(`the deck's own sentence: “${empty.textContent ?? ""}”`);
      tabsRef.current.textContent = bits.join(" · ");
    }
    if (viewportRef.current) {
      const labels = viewportLabelsIn(node);
      const bits = [
        labels.length === 0
          ? "no viewport yet"
          : `${labels.length} viewport${labels.length === 1 ? "" : "s"} named ${labels
              .map((label) => `“${label}”`)
              .join(" ")}`,
      ];
      bits.push(`${ready} session${ready === 1 ? "" : "s"} reported ready`);
      bits.push(input ? `last bytes ${input.bytes} from ${input.from}` : "no bytes typed");
      bits.push(
        size
          ? `the grid settled at ${size.cols} columns by ${size.rows} rows in ${size.from}`
          : "no grid reported yet",
      );
      bits.push(failure ? `the engine failed: ${failure}` : "no engine error");
      viewportRef.current.textContent = bits.join(" · ");
    }
    if (captionRef.current) {
      captionRef.current.textContent = captionFor(state, node);
    }
  };
  const writeBack = write;

  useEffect(() => {
    writeBack.current();
  });

  useEffect(() => {
    const node = watched.current;
    if (!node) return;
    const observer = new MutationObserver(() => writeBack.current());
    observer.observe(node, {
      attributes: true,
      attributeFilter: ["class", "style"],
      childList: true,
      subtree: true,
      characterData: true,
    });
    writeBack.current();
    return () => observer.disconnect();
  }, [state, input, ready, failure, size]);

  const surface = props.surface;
  const markReady = () => setReady((count) => count + 1);

  return (
    <div
      ref={root}
      className={`${STAGE_CLASS} relative w-full`}
      {...{ [ROOT_ATTR]: "true" }}
    >
      <p
        ref={captionRef}
        {...{ [CAPTION_ATTR]: "true" }}
        className="mb-3 text-sm leading-6 text-neutral-600 dark:text-neutral-400"
      />
      <div ref={watched} className="w-full">
        {props.deck ? (
          <TerminalTabs
            {...surface}
            sessions={props.sessions}
            defaultValue={props.defaultValue}
            readOnly={state.readOnly === true ? true : undefined}
            addLabel={String(state.addLabel ?? "New terminal")}
            closeLabel={String(state.closeLabel ?? "Close terminal")}
            emptyState={
              String(state.emptyWords ?? "").trim().length > 0
                ? String(state.emptyWords)
                : undefined
            }
            ariaLabel={String(state.sessionsLabel ?? "Terminal sessions")}
            onAdd={props.add ? () => undefined : undefined}
            onClose={props.close ? () => undefined : undefined}
            options={props.options}
            terminalTheme={props.terminalTheme}
            onData={(id, bytes) => record(id, bytes)}
            onResize={(id, next) => setSize({ from: id, ...next })}
            onReady={markReady}
            onError={(id, error) => setFailure(`session ${id}: ${error.message}`)}
          />
        ) : (
          <Terminal
            {...surface}
            initialData={props.initialData}
            readOnly={state.readOnly === true ? true : undefined}
            ariaLabel={String(state.ariaLabel ?? "Terminal")}
            options={props.options}
            terminalTheme={props.terminalTheme}
            onData={(bytes) => record("the card", bytes)}
            onResize={(next) => setSize({ from: "the card", ...next })}
            onReady={markReady}
            onError={(error) => setFailure(`the card: ${error.message}`)}
          />
        )}
      </div>
      <span ref={surfaceRef} hidden {...{ [REPORT_ATTR]: SURFACE_REPORT }} />
      <span ref={tabsRef} hidden {...{ [REPORT_ATTR]: TABS_REPORT }} />
      <span ref={viewportRef} hidden {...{ [REPORT_ATTR]: VIEWPORT_REPORT }} />
    </div>
  );
}

/**
 * A new stage when the reader moves a knob the kit only reads while mounting.
 *
 * `initialData` is written once, when the viewport's engine reports ready, and
 * `defaultValue` only seeds which session opens — so a stage that kept its mount would
 * go on showing the transcript the reader has since replaced, and a deck still open on
 * the session it opened with. Remounting is the honest way to let either be seen.
 */
export function TerminalStage(preview: PlaygroundPreviewProps) {
  const { state } = preview;
  const shape = previewPropsOf(state);
  const key =
    state.deck === "deck"
      ? `deck:${shape.sessions.map((session) => session.id).join(",")}:${String(
          state.startAt ?? "",
        )}`
      : `card:${String(state.transcript ?? "")}`;
  return <Stage key={key} {...preview} />;
}

/* ── The page's playground ─────────────────────────────────────────────────────── */

export function TerminalPlayground() {
  const playground = usePlayground(terminalConfig);
  return (
    <Playground
      playground={playground}
      preview={TerminalStage}
      code={terminalCode}
      filename="Terminal.tsx"
      hint={hintFor}
    />
  );
}

export default TerminalPlayground;
