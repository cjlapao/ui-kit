/**
 * The Truncated Text page's shared facts.
 *
 * Two files own what this page shows. `TruncatedText.tsx` decides what is cut
 * off, whether the element can be reached, and whether the wrapper exists;
 * `TooltipWrapper.tsx` decides when the full string appears, what attributes
 * arrive on the element while it does, and where the box lands. The fixture
 * keeps the two apart: every claim here names the file that carries it, and the
 * tables say which props belong to which.
 *
 * Nothing in this file renders the component; the stage does that and reads the
 * document back through `textFactsOf`, so a fact is only ever something a
 * script saw in the DOM.
 */
import type { PropDoc } from "../../shared/A11ySections";

/* ------------------------------------------------------------------ markers */

export const ROOT_ATTR = "data-tt-root";
export const STAGE_ATTR = "data-tt-stage";
export const FRAME_ATTR = "data-tt-frame";
export const REPORT_ATTR = "data-tt-report";
export const CAPTION_ATTR = "data-tt-caption";
export const FACT_ATTR = "data-tt-fact";
export const HINT_ATTR = "data-tt-hint";
export const SIBLING_ATTR = "data-tt-sibling";

export const STAGE_CLASS = "kit-docs-truncated-text-stage";

/** Where a test or a fact finds each piece the stage draws. */
export const SELECTORS = {
  /** The element the component renders: it always carries its own `truncate`. */
  text: `[${FRAME_ATTR}] .truncate`,
  frame: `[${FRAME_ATTR}]`,
  report: `[${REPORT_ATTR}]`,
  caption: `[${CAPTION_ATTR}]`,
  fact: `[${FACT_ATTR}]`,
  hint: `[${HINT_ATTR}]`,
  sibling: `[${SIBLING_ATTR}]`,
  tooltip: '[role="tooltip"]',
} as const;

/* --------------------------------------------------------------------- copy */

/** The application's own words: the kit is handed these, it does not write them. */
export const APP_COPY = {
  digest:
    "sha256:9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08 — a digest long enough to need truncating",
  sentence:
    "The attachment name the reader chose, which nobody in the product team ever kept under forty characters",
  short: "Short enough",
  frameLabel: "Row label",
  sibling: "2.4 MB",
  frameHint:
    "Tab to the label while it is cut off — the wrapper answers focus as plainly as it answers a pointer, and takes the tip away on the way out.",
} as const;

/** The strings the two files print themselves, with nowhere to translate them. */
export interface KitString {
  text: string;
  usedFor: string;
  owner: string;
}

/**
 * There are none, and that is the page's internationalization claim: the only
 * legible thing on the component is the string the application passed. The list
 * is kept as a list so the page can say so from the same source the test checks.
 */
export const ENGLISH_ONLY: KitString[] = [];

/** Names a reader might look for in a catalog. None has ever been added. */
export const NEVER_TRANSLATED = [
  "kit.truncatedText",
  "kit.tooltip",
  "kit.tooltipWrapper",
] as const;

/* ------------------------------------------------------------------- frames */

export const FRAME_MIN = 120;
export const FRAME_MAX = 640;
export const FRAME_DEFAULT = 280;
export const FRAME_STEP = 20;

/** The reveal wait the page opens with, against the 2000 the props document. */
export const DEMO_DELAY = 300;

export const TOOLTIP_SELECTORS = {
  box: '[role="tooltip"]',
  arrow: '[role="tooltip"] span[aria-hidden="true"]',
} as const;

/* -------------------------------------------------------------------- facts */

export interface TooltipFacts {
  present: boolean;
  text: string;
  side: string;
  arrow: boolean;
}

export interface TextFacts {
  present: boolean;
  /** Upper-case tag name of the element the component rendered, or "". */
  tag: string;
  /** What the reader can read out of that element. */
  says: string;
  classes: string;
  /** Whether the component's own `truncate` utility is on the element. */
  clipped: boolean;
  /** Whether the focus ring classes came with it. */
  ring: boolean;
  /** Whether the element is in the tab order — the truncation verdict. */
  tabbable: boolean;
  describedBy: string | null;
  /** Whether the outer `min-w-0` div is between the frame and the element. */
  wrapper: boolean;
  wrapperClass: string;
  /** The frame's inline width, as the control set it. */
  box: string;
  sibling: boolean;
  tooltip: TooltipFacts | null;
}

export const EMPTY_FACTS: TextFacts = {
  present: false,
  tag: "Nothing mounted",
  says: "Nothing — no element to read",
  classes: "No element",
  clipped: false,
  ring: false,
  tabbable: false,
  describedBy: null,
  wrapper: false,
  wrapperClass: "No wrapper",
  box: "No frame",
  sibling: false,
  tooltip: null,
};

const NO_TOOLTIP: TooltipFacts = {
  present: false,
  text: "No tooltip on the page",
  side: "Not placed",
  arrow: false,
};

/** The one honest read of the document. Takes the stage root, returns what is visible. */
export function textFactsOf(root: HTMLElement | null): TextFacts {
  if (!root) return EMPTY_FACTS;
  const node = root.querySelector<HTMLElement>(SELECTORS.text);
  const frame = root.querySelector<HTMLElement>(SELECTORS.frame);
  const sibling = root.querySelector<HTMLElement>(SELECTORS.sibling);
  const tip = document.querySelector<HTMLElement>(TOOLTIP_SELECTORS.box);

  const classes = node?.getAttribute("class") ?? "";
  const wrapper = node?.parentElement ?? null;

  return {
    present: !!node,
    tag: node ? node.tagName : "Nothing mounted",
    says: node ? node.textContent || "No text" : "Nothing — no element to read",
    classes: classes.length > 0 ? classes : "No classes",
    clipped: classes.includes("truncate"),
    ring: classes.includes("focus-visible:ring-2"),
    tabbable: node?.tabIndex === 0,
    describedBy: node?.getAttribute("aria-describedby") ?? null,
    wrapper: !!wrapper && wrapper !== frame && wrapper.className.includes("min-w-0"),
    wrapperClass: wrapper ? wrapper.className || "No classes" : "No wrapper",
    box: frame?.style.width || "No frame",
    sibling: !!sibling,
    tooltip: tip
      ? {
          present: true,
          text: tip.textContent || "Empty",
          side: tip.getAttribute("data-side") ?? "Not placed",
          arrow: !!tip.querySelector('span[aria-hidden="true"]'),
        }
      : NO_TOOLTIP,
  };
}

export function sameFacts(a: TextFacts, b: TextFacts): boolean {
  return (
    a.present === b.present &&
    a.tag === b.tag &&
    a.says === b.says &&
    a.classes === b.classes &&
    a.clipped === b.clipped &&
    a.ring === b.ring &&
    a.tabbable === b.tabbable &&
    a.describedBy === b.describedBy &&
    a.wrapper === b.wrapper &&
    a.wrapperClass === b.wrapperClass &&
    a.box === b.box &&
    a.sibling === b.sibling &&
    a.tooltip?.present === b.tooltip?.present &&
    a.tooltip?.text === b.tooltip?.text &&
    a.tooltip?.side === b.tooltip?.side
  );
}

/** One sentence, from the document, about what the document currently shows. */
export function captionOf(facts: TextFacts): string {
  if (!facts.present) return "Nothing has mounted yet.";
  const head = `A ${facts.tag.toLowerCase()} in a ${facts.box} box, ${facts.clipped ? "clipped by the truncate utility" : "not clipped"}`;
  if (facts.tabbable) {
    return `${head}: it is cut off, so it takes a tab stop${
      facts.ring ? " and a focus ring" : ""
    }, and the full string is${facts.tooltip?.present ? " on screen" : " waiting behind the delay"}.`;
  }
  return `${head}: it fits, so there is no tab stop, no description reference${
    facts.wrapper ? ", and the min-w-0 wrapper stands behind it" : ""
  }.`;
}

export const FACT_LABELS = {
  element: "Element",
  says: "What it says",
  clipped: "Clipped",
  tab: "Tab stop",
  described: "Description",
  ring: "Focus ring",
  wrapper: "Wrapper",
  box: "Box",
  tooltip: "Tooltip",
  side: "Tooltip side",
  sibling: "Beside it",
} as const;

export interface FactRow {
  label: string;
  read: string;
}

export function factRowsOf(facts: TextFacts): FactRow[] {
  return [
    { label: FACT_LABELS.element, read: facts.present ? facts.tag : "Nothing mounted" },
    { label: FACT_LABELS.says, read: facts.says },
    {
      label: FACT_LABELS.clipped,
      read: facts.clipped ? "The truncate utility is on the element" : "No truncate class",
    },
    {
      label: FACT_LABELS.tab,
      read: facts.tabbable
        ? "In the tab order — the text is cut off"
        : "Not in the tab order — nothing is cut off",
    },
    {
      label: FACT_LABELS.described,
      read: facts.describedBy ? `aria-describedby → ${facts.describedBy}` : "No description reference",
    },
    {
      label: FACT_LABELS.ring,
      read: facts.ring ? "A focus-visible ring is styled" : "No ring — the element cannot be focused",
    },
    {
      label: FACT_LABELS.wrapper,
      read: facts.wrapper ? "A min-w-0 div stands between the box and the text" : "No wrapper — the text is the box's child",
    },
    { label: FACT_LABELS.box, read: facts.box },
    {
      label: FACT_LABELS.tooltip,
      read: facts.tooltip?.present ? facts.tooltip.text : "Nothing is on screen to read",
    },
    { label: FACT_LABELS.side, read: facts.tooltip?.side ?? "Not placed" },
    {
      label: FACT_LABELS.sibling,
      read: facts.sibling ? "Something else is sharing the row" : "The text has the row to itself",
    },
  ];
}

/* --------------------------------------------------------------------- keys */

export interface KeyboardBinding {
  keys: string[];
  action: string;
}

/**
 * The bindings that answer. Both files were read: neither contains a key
 * handler, so the list is the focus stop `TruncatedText.tsx` writes itself and
 * what `TooltipWrapper.tsx` hangs off it.
 */
export const TEXT_KEYS: KeyboardBinding[] = [
  {
    keys: ["Tab"],
    action:
      "Reaches the label, but only while the text is cut off — while it fits, the element carries no tabIndex and the page gains no stop. Arriving is enough: TooltipWrapper treats focus exactly as it treats a pointer entering, so the reveal waits out the delay and the full string appears.",
  },
  {
    keys: ["Shift", "Tab"],
    action:
      "Leaves again, and leaving is the dismiss: TooltipWrapper hangs hide on blur, so the tip comes down and the pending reveal is cancelled before it fires.",
  },
];

/** Keys a reader might reach for because a tooltip feels dismissible. */
export const TEXT_KEYLESS: KeyboardBinding[] = [
  {
    keys: ["Esc"],
    action:
      "Nothing. Neither file binds a key, so there is no way to dismiss the tip but to move focus away or take the pointer off. That is the WAI reading — a tooltip is not a dialog — but it surprises readers who arrived from a menu.",
  },
  {
    keys: ["Enter", "Space"],
    action:
      "Nothing, and correctly so: the element is a label, not a control. It is focusable only so the string can be read, and activating it would be a lie about what it does.",
  },
  {
    keys: ["ArrowLeft", "ArrowRight"],
    action:
      "Nothing. The element is one run of text; the caret belongs to the page, not to the label.",
  },
];

/* ------------------------------------------------------------------ tables */

export const TEXT_TABLE_TITLES = [
  "TruncatedText",
  "What arrives on the element",
  "What the tooltip has that this component does not",
] as const;

export const TEXT_TABLES: PropDoc[][] = [
  [
    {
      name: "text",
      type: "string",
      description:
        "The one required prop: the string to display, and the string the tooltip repeats in full. It is also the only dependency of the measuring effect: change it and the cut-off verdict is taken again.",
    },
    {
      name: "className",
      type: "string",
      description:
        "Appended after the truncate utility and, when the text is cut off, after the focus-ring classes — so a page can override the type without fighting the utility that clips it.",
    },
    {
      name: "delay",
      type: "number",
      default: "2000",
      description:
        "Milliseconds before the tooltip appears, handed straight to TooltipWrapper. Two seconds is what the file documents and what the code defaults to; a page demonstrating the tip will want a tenth of it.",
    },
    {
      name: "as",
      type: '"div" | "span" | "p"',
      default: '"div"',
      description:
        "Which element to render. The three are interchangeable as far as the component is concerned — it writes the same attributes onto whichever one — but a span inside a paragraph keeps the markup honest.",
    },
    {
      name: "tooltipPosition",
      type: "TooltipPosition",
      default: '"top"',
      description:
        "The preferred side, forwarded to the wrapper as `position`. It is a preference: the placement model flips to the opposite side, then to a perpendicular one, when there is no room — and it reads geometry only, never `dir`.",
    },
    {
      name: "noWrapper",
      type: "boolean",
      default: "false",
      description:
        "Drops the outer `<div class=\"min-w-0\">`. The wrapper is what lets a flex child shrink below its content at all, so leaving it off is a claim that the page sizes the element itself, usually with `min-w-0 flex-1` in `className`.",
    },
    {
      name: "…nothing else",
      type: "—",
      description:
        "The component destructures six props and spreads nothing: an `id`, a `title`, a `data-*` or an event handler handed to TruncatedText is dropped on the floor, not forwarded to the element. Put it in the page's own wrapper instead.",
    },
  ],
  [
    {
      name: "tabIndex",
      type: "0 | undefined",
      description:
        "Written by TruncatedText itself, and only while the measurement says the text is cut. A label that fits is not a tab stop, which is the whole reason the component owns this rather than leaving it to the caller.",
    },
    {
      name: "className (assembled)",
      type: "string",
      description:
        "The truncate utility always; the focus-visible ring pair only while cut off, because a ring on an element no keyboard can reach is decoration; then whatever the page passed.",
    },
    {
      name: "aria-describedby",
      type: "string | undefined",
      description:
        "Written by TooltipWrapper, and only while the tip exists — the WAI reading, since a permanent reference to an id that is not in the document is a dangling one most readers skip. The id is a useId, so it differs per instance and per render tree.",
    },
    {
      name: "onMouseEnter / onMouseLeave",
      type: "handlers",
      description:
        "Replaced by the wrapper, which schedules and cancels the reveal and then calls whatever the child's own props held. The child here passes no handlers of its own, so nothing is shadowed.",
    },
    {
      name: "onFocus / onBlur",
      type: "handlers",
      description:
        "The same pair for the keyboard: focus shows, blur hides. This is the half that made the tab stop worth adding — a focusable label whose focus did nothing would only lengthen the page.",
    },
    {
      name: "role, id, data-side, data-color-scheme",
      type: "attributes",
      description:
        "Not on the label: they belong to the tip, a fixed-position div portalled to document.body, hidden until it has been measured and given a side by the placement model.",
    },
  ],
  [
    {
      name: "variant",
      type: '"surface" | "inverted"',
      description:
        "TooltipWrapper paints whichever variant it is told and defaults to surface. TruncatedText never says, so a cut-off label can be made to match a dark toolbar's tip only by not using this component.",
    },
    {
      name: "disabled",
      type: "boolean",
      description:
        "Suppresses a tip that would otherwise cover a popup the trigger owns. There is no way to reach it from here, so a truncated label inside an open Menu has to rely on the wrapper's own check for a `[data-menu-open]` anchor.",
    },
    {
      name: "offset",
      type: "number",
      default: "8",
      description:
        "Gap in px between the label and the box. Fixed at the wrapper's default here, like the two below it.",
    },
    {
      name: "margin",
      type: "number",
      default: "8",
      description:
        "The distance the placement model keeps from every viewport edge while clamping the box into it.",
    },
    {
      name: "boundary",
      type: "HTMLElement | null",
      description:
        "An element to keep the tip inside instead of the viewport — a scroll container, a panel. Unreachable from this component, so a truncated label deep inside a scroller gets a tip clamped to the screen.",
    },
  ],
];

/* ----------------------------------------------------------------- excerpts */

/** One quoted line per entry, verbatim from the file named in the header line. */
export function excerpt(file: string, lines: readonly string[]): string[] {
  return [`// ${file}`, ...lines];
}

const METER_FILE = "react/src/components/TruncatedText.tsx";
const WRAPPER_FILE = "react/src/components/TooltipWrapper.tsx";
const PLACEMENT_FILE = "common/tooltip/placement.ts";
const TOKENS_FILE = "common/tooltip/tokens.ts";

export const MEASURE_EXCERPTS = excerpt(METER_FILE, [
  "  useEffect(() => {",
  "    const el = ref.current;",
  "    if (!el) return;",
  "    const check = () => {",
  "      if (el.isConnected) setTruncated(el.scrollWidth > el.clientWidth);",
  "    };",
  "    const observer = new ResizeObserver(check);",
  "    observer.observe(el);",
  "    check();",
  "    return () => observer.disconnect();",
  "  }, [text]);",
]);

export const FOCUS_EXCERPTS = excerpt(METER_FILE, [
  "        tabIndex={truncated ? 0 : undefined}",
  "        className={[",
  '          "truncate",',
  "          truncated &&",
  '            "rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400",',
  "          className,",
  "        ]",
  "          .filter(Boolean)",
  '          .join(" ")}',
]);

export const DELEGATE_EXCERPTS = excerpt(METER_FILE, [
  "  const inner = (",
  "    <TooltipWrapper",
  "      text={truncated ? text : undefined}",
  "      delay={delay}",
  "      position={tooltipPosition}",
  "    >",
]);

export const WRAPPER_EXCERPTS = excerpt(METER_FILE, [
  "  if (noWrapper) return inner;",
  '  return <div className="min-w-0">{inner}</div>;',
]);

export const DEFAULTS_EXCERPTS = excerpt(METER_FILE, [
  "  delay = 2000,",
  '  as: Tag = "div",',
  '  tooltipPosition = "top",',
  "  noWrapper = false,",
]);

export const CLONE_EXCERPTS = excerpt(WRAPPER_FILE, [
  "  const child = React.cloneElement(children, {",
  '    "aria-describedby": visible && text ? tooltipId : undefined,',
  "    onMouseEnter: handleMouseEnter,",
  "    onMouseLeave: handleMouseLeave,",
  "    onFocus: handleFocus,",
  "    onBlur: handleBlur,",
  "    onPointerDown: handlePointerDown,",
  "  });",
]);

export const SHOW_EXCERPTS = excerpt(WRAPPER_FILE, [
  "      if (!text || disabled) return;",
  "      if (anchorsOpenSurface(anchor)) return;",
  "      anchorElRef.current = anchor;",
  "      triggerRectRef.current = anchor.getBoundingClientRect();",
  "      if (timerRef.current === null && !visibleRef.current) {",
  "        setPlacement(null);",
  "        timerRef.current = setTimeout(() => {",
  "          timerRef.current = null;",
  "          visibleRef.current = true;",
  "          setVisible(true);",
  "        }, delay);",
  "      }",
  "      syncNet();",
]);

export const HIDE_EXCERPTS = excerpt(WRAPPER_FILE, [
  "  const collapse = useCallback(() => {",
  "    if (timerRef.current) {",
  "      clearTimeout(timerRef.current);",
  "      timerRef.current = null;",
  "    }",
  "    visibleRef.current = false;",
  "    setVisible(false);",
  "    setPlacement(null);",
  "    syncNet();",
  "  }, [syncNet]);",
]);

export const TIPBOX_EXCERPTS = excerpt(WRAPPER_FILE, [
  "            ref={tooltipRef}",
  "            id={tooltipId}",
  '            role="tooltip"',
  "            data-color-scheme={colorScheme ?? undefined}",
  "            data-side={side}",
  '              "pointer-events-none max-w-xs rounded-md px-2.5 py-1.5 text-xs leading-snug",',
]);

export const WRAPPER_DEFAULTS_EXCERPTS = excerpt(WRAPPER_FILE, [
  "  delay = 1000,",
  '  position = "top",',
  '  variant = "surface",',
  "  offset = 8,",
  "  margin = 8,",
]);

export const POSITION_EXCERPTS = excerpt(PLACEMENT_FILE, [
  'export const TOOLTIP_POSITIONS = ["top", "bottom", "left", "right"] as const;',
  "export type TooltipPosition = (typeof TOOLTIP_POSITIONS)[number];",
]);

export const VARIANT_EXCERPTS = excerpt(TOKENS_FILE, [
  'export const TOOLTIP_VARIANTS = ["surface", "inverted"] as const;',
]);

/** Everything the page quotes, for the test that checks every line is verbatim. */
export const EXCERPT_GROUPS = [
  ["measure", MEASURE_EXCERPTS, METER_FILE],
  ["focus", FOCUS_EXCERPTS, METER_FILE],
  ["delegate", DELEGATE_EXCERPTS, METER_FILE],
  ["wrapper", WRAPPER_EXCERPTS, METER_FILE],
  ["defaults", DEFAULTS_EXCERPTS, METER_FILE],
  ["clone", CLONE_EXCERPTS, WRAPPER_FILE],
  ["show", SHOW_EXCERPTS, WRAPPER_FILE],
  ["hide", HIDE_EXCERPTS, WRAPPER_FILE],
  ["tipbox", TIPBOX_EXCERPTS, WRAPPER_FILE],
  ["wrapper-defaults", WRAPPER_DEFAULTS_EXCERPTS, WRAPPER_FILE],
  ["position", POSITION_EXCERPTS, PLACEMENT_FILE],
  ["variant", VARIANT_EXCERPTS, TOKENS_FILE],
] as const;
