/**
 * The Carousel playground's schema, and the demo the Code view prints.
 *
 * Twenty-eight props, one of them required, and the four that decide what the
 * reader is looking at are not the four a docstring would pick: `items.length`
 * against `numVisible` (no pages, so every control disabled), `page` being
 * present at all (controlled, and the clone wrap stops running), `autoplayInterval`
 * (which quietly turns `circular` on) and `branch` — a knob, not a prop, that
 * walks the component through its loading, error and empty arms.
 *
 * Every `default` here is the component's own: `numVisible` really is 1, `color`
 * really is `"blue"`, `viewportHeight` really is `"300px"`. Levers the component
 * never names (`slides`, `branch`, `page`, `report`, `renderItem`, `header`,
 * `footer`, `loadingState`, `errorState`) carry `prop: null` and are written out
 * by hand below, because they drive the demo rather than the element.
 */
import type {
  PlaygroundCodeContext,
  PlaygroundConfig,
  PlaygroundField,
  PlaygroundGroup,
  PlaygroundState,
} from "../../shared/playground";
import {
  COLOR_CONTROL,
  EMPTY_MESSAGE_DEFAULT,
  ERROR_MESSAGE,
  ERROR_STATE_TEXT,
  LOADING_STATE_TEXT,
  NEXT_LABEL_DEFAULT,
  PREV_LABEL_DEFAULT,
  REGION_LABEL_DEFAULT,
  SLIDES,
} from "./carouselFixture";

const str = (state: PlaygroundState, id: string, fallback: string): string => {
  const value = state[id];
  return typeof value === "string" && value !== "" ? value : fallback;
};

const num = (state: PlaygroundState, id: string, fallback: number): number => {
  const value = Number(state[id] ?? fallback);
  return Number.isFinite(value) ? value : fallback;
};

const on = (state: PlaygroundState, id: string): boolean => state[id] === true;

/** A knob read as text, with the component's own default behind it. */
export const textOf = (state: PlaygroundState, id: string, fallback: string): string =>
  str(state, id, fallback);

/* ── the predicates every `when` and every print consults ─────────────────── */

export type Branch = "content" | "loading" | "error-string" | "error-node" | "empty";

export const branchOf = (state: PlaygroundState): Branch => {
  const value = state.branch;
  return value === "loading" ||
    value === "error-string" ||
    value === "error-node" ||
    value === "empty"
    ? value
    : "content";
};

const CONTENT = (state: PlaygroundState) => branchOf(state) === "content";
const LOADING = (state: PlaygroundState) => branchOf(state) === "loading";
const ERRORED = (state: PlaygroundState) => branchOf(state).startsWith("error");
const EMPTIED = (state: PlaygroundState) => branchOf(state) === "empty";
const VERTICAL = (state: PlaygroundState) => str(state, "orientation", "horizontal") === "vertical";
export const autoplayOf = (state: PlaygroundState): number => num(state, "autoplay", 0);
export const pageOf = (state: PlaygroundState): number | null => {
  const value = state.page;
  if (value === undefined || value === "uncontrolled") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.max(0, Math.floor(parsed)) : null;
};
export const slidesOf = (state: PlaygroundState): number =>
  Math.max(0, Math.min(SLIDES.length, Math.floor(num(state, "slides", 8))));
export const visibleOf = (state: PlaygroundState): number =>
  Math.max(1, Math.floor(num(state, "numVisible", 1)));
export const numScrollOf = (state: PlaygroundState): number =>
  Math.max(1, Math.floor(num(state, "numScroll", 1)));
export const controlled = (state: PlaygroundState): boolean => pageOf(state) !== null;

/** What the stage and the page both need: does the carousel have anywhere to go? */
export function pageFacts(state: PlaygroundState): {
  slides: number;
  numVisible: number;
  numScroll: number;
  pages: number;
  circular: boolean;
  autoplay: number;
} {
  const slides = slidesOf(state);
  const numVisible = visibleOf(state);
  const numScroll = numScrollOf(state);
  const autoplay = autoplayOf(state);
  const pages = slides >= numVisible ? Math.max(1, Math.ceil((slides - numVisible) / numScroll) + 1) : 0;
  const circular = (on(state, "circular") || autoplay > 0) && slides > numVisible;
  return { slides, numVisible, numScroll, pages, circular, autoplay };
}

const GROUPS: PlaygroundGroup[] = [
  { id: "content", title: "Content", defaultOpen: true },
  { id: "paging", title: "Paging", defaultOpen: true },
  { id: "chrome", title: "Chrome", defaultOpen: false },
  { id: "states", title: "States", defaultOpen: false },
];

const NUMBER_OPTIONS = (values: number[]) =>
  values.map((value) => ({ label: String(value), value: String(value) }));

export const CAROUSEL_FIELDS: PlaygroundField[] = [
  /* ── content ─────────────────────────────────────────────────────────────── */
  {
    kind: "number",
    id: "slides",
    label: "Slides",
    group: "content",
    default: 8,
    min: 0,
    max: SLIDES.length,
    step: 1,
    prop: null,
  },
  {
    kind: "toggle",
    id: "renderItem",
    label: "Draw items with renderItem",
    group: "content",
    default: true,
    prop: null,
  },
  {
    kind: "toggle",
    id: "header",
    label: "Header",
    group: "content",
    default: true,
    prop: null,
  },
  {
    kind: "toggle",
    id: "footer",
    label: "Footer",
    group: "content",
    default: false,
    prop: null,
  },

  /* ── paging ──────────────────────────────────────────────────────────────── */
  {
    kind: "choice",
    id: "numVisible",
    label: "Items visible",
    group: "paging",
    default: "1",
    docDefault: "1",
    options: NUMBER_OPTIONS([1, 2, 3, 4]),
    control: "segments",
    valueType: "number",
  },
  {
    kind: "choice",
    id: "numScroll",
    label: "Items per navigation",
    group: "paging",
    default: "1",
    docDefault: "1",
    options: NUMBER_OPTIONS([1, 2, 3]),
    control: "segments",
    valueType: "number",
  },
  {
    kind: "choice",
    id: "page",
    label: "Who owns the page",
    group: "paging",
    default: "uncontrolled",
    options: [
      { label: "The carousel", value: "uncontrolled" },
      { label: "The app — page 1", value: "0" },
      { label: "The app — page 2", value: "1" },
      { label: "The app — page 3", value: "2" },
    ],
    control: "select",
    prop: null,
    when: CONTENT,
  },
  {
    kind: "toggle",
    id: "report",
    label: "Log every page change",
    group: "paging",
    default: false,
    prop: null,
    when: (state) => CONTENT(state) && !controlled(state),
  },
  {
    kind: "choice",
    id: "defaultPage",
    label: "Starts on",
    group: "paging",
    default: "0",
    docDefault: "0",
    options: NUMBER_OPTIONS([0, 1, 2]),
    control: "segments",
    valueType: "number",
    when: (state) => CONTENT(state) && !controlled(state),
  },
  {
    kind: "toggle",
    id: "circular",
    label: "Circular",
    group: "paging",
    default: false,
    docDefault: false,
    when: CONTENT,
  },
  {
    kind: "choice",
    id: "autoplay",
    label: "Autoplay",
    group: "paging",
    default: "0",
    docDefault: "0",
    options: [
      { label: "Off", value: "0" },
      { label: "Every second", value: "1000" },
      { label: "Every two seconds", value: "2000" },
      { label: "Every three seconds", value: "3000" },
    ],
    control: "select",
    valueType: "number",
    prop: "autoplayInterval",
    when: CONTENT,
  },

  /* ── chrome ──────────────────────────────────────────────────────────────── */
  {
    kind: "choice",
    id: "orientation",
    label: "Orientation",
    group: "chrome",
    default: "horizontal",
    docDefault: "horizontal",
    options: [
      { label: "Horizontal", value: "horizontal" },
      { label: "Vertical", value: "vertical" },
    ],
    control: "segments",
  },
  {
    kind: "text",
    id: "viewportHeight",
    label: "Viewport height",
    group: "chrome",
    default: "300px",
    docDefault: "300px",
    placeholder: "300px",
    when: VERTICAL,
  },
  {
    kind: "number",
    id: "gap",
    label: "Gap between slides",
    group: "chrome",
    default: 8,
    docDefault: 8,
    min: 0,
    max: 48,
    step: 4,
  },
  {
    kind: "custom",
    id: "color",
    label: "Colour",
    group: "chrome",
    default: "blue",
    docDefault: "blue",
    render: COLOR_CONTROL,
  },
  {
    kind: "toggle",
    id: "showNavigators",
    label: "Show navigators",
    group: "chrome",
    default: true,
    docDefault: true,
  },
  {
    kind: "toggle",
    id: "showIndicators",
    label: "Show indicators",
    group: "chrome",
    default: true,
    docDefault: true,
  },
  {
    kind: "text",
    id: "ariaLabel",
    label: "Region name",
    group: "chrome",
    default: REGION_LABEL_DEFAULT,
    docDefault: REGION_LABEL_DEFAULT,
  },
  {
    kind: "text",
    id: "prevLabel",
    label: "Previous button name",
    group: "chrome",
    default: PREV_LABEL_DEFAULT,
    docDefault: PREV_LABEL_DEFAULT,
    when: (state) => state.showNavigators !== false,
  },
  {
    kind: "text",
    id: "nextLabel",
    label: "Next button name",
    group: "chrome",
    default: NEXT_LABEL_DEFAULT,
    docDefault: NEXT_LABEL_DEFAULT,
    when: (state) => state.showNavigators !== false,
  },

  /* ── states ──────────────────────────────────────────────────────────────── */
  {
    kind: "choice",
    id: "branch",
    label: "Which branch",
    group: "states",
    default: "content",
    options: [
      { label: "The slides", value: "content" },
      { label: "Loading", value: "loading" },
      { label: "Error, as a string", value: "error-string" },
      { label: "Error, as a node", value: "error-node" },
      { label: "Empty", value: "empty" },
    ],
    control: "select",
    prop: null,
  },
  {
    kind: "toggle",
    id: "loadingState",
    label: "Custom loading content",
    group: "states",
    default: false,
    prop: null,
    when: LOADING,
  },
  {
    kind: "toggle",
    id: "errorState",
    label: "Custom error content",
    group: "states",
    default: false,
    prop: null,
    when: ERRORED,
  },
  {
    kind: "text",
    id: "emptyMessage",
    label: "Empty message",
    group: "states",
    default: EMPTY_MESSAGE_DEFAULT,
    docDefault: EMPTY_MESSAGE_DEFAULT,
    when: EMPTIED,
  },
];

export const CAROUSEL_CONFIG: PlaygroundConfig = { groups: GROUPS, fields: CAROUSEL_FIELDS };

/* ── the printed demo ─────────────────────────────────────────────────────── */

const REACT_IMPORT = `import { useState } from "react";`;

const FIGURE = [
  "<figure className=\"rounded-xl border border-neutral-200 p-4 dark:border-neutral-700\">",
  "  <figcaption className=\"text-sm text-neutral-500\">{note.title}</figcaption>",
  "  <p className=\"mt-2 text-xs text-neutral-400\">{note.body}</p>",
  "</figure>",
].join("\n");

function itemsDeclaration(slides: number): string {
  const rows = SLIDES.slice(0, slides).map(
    (note) =>
      `  { title: ${JSON.stringify(note.title)}, body: ${JSON.stringify(note.body)} },`,
  );
  if (rows.length === 0) return "const NOTES = [];";
  return ["const NOTES = [", ...rows, "];"].join("\n");
}

export function carouselCode({ state, h }: PlaygroundCodeContext): string {
  const branch = branchOf(state);
  const slides = slidesOf(state);
  const controlledPage = pageOf(state);
  const drawing = state.renderItem !== false;
  const errored = branch === "error-string" || branch === "error-node";

  const attributes: string[] = [];
  attributes.push("items={NOTES}");
  if (branch !== "empty" && drawing) {
    attributes.push(`renderItem={(note) => (\n${h.indent(FIGURE, 6)}\n      )}`);
  }

  attributes.push(...h.props());

  if (branch === "loading") {
    attributes.push("loading");
    if (on(state, "loadingState")) {
      attributes.push(`loadingState={<p className="p-8 text-center text-sm">${LOADING_STATE_TEXT}</p>}`);
    }
  }
  if (errored) {
    attributes.push(
      branch === "error-string"
        ? `error=${JSON.stringify(ERROR_MESSAGE)}`
        : `error={<p>${ERROR_MESSAGE}</p>}`,
    );
    if (on(state, "errorState")) {
      attributes.push(`errorState={<p className="p-8 text-center text-sm">${ERROR_STATE_TEXT}</p>}`);
    }
  }
  if (controlledPage !== null) {
    attributes.push("page={page}");
    attributes.push("onPageChange={(next) => setPage(next)}");
  } else if (on(state, "report")) {
    attributes.push("onPageChange={(next) => setSeen(next)}");
  }
  if (on(state, "header")) {
    attributes.push("header={<p className=\"text-xs uppercase tracking-widest\">Shipped this week</p>}");
  }
  if (on(state, "footer")) {
    attributes.push("footer={<p className=\"text-xs\">Eight notes, released together.</p>}");
  }

  const carousel = h.element("Carousel", attributes, 1, undefined);

  const lines = ["export default function ReleaseTour() {"];
  if (controlledPage !== null) lines.push("  const [page, setPage] = useState(0);");
  if (controlledPage === null && on(state, "report"))
    lines.push("  const [seen, setSeen] = useState(0);");
  if (controlledPage !== null || on(state, "report")) lines.push("");
  lines.push("  return (");
  lines.push(
    "    // The empty and error arms replace the track, the dots and the navigators,",
  );
  lines.push("    // but the header above and the footer below survive all four branches.",
  );
  lines.push(h.indent(carousel, 6));
  lines.push("  );");
  lines.push("}");

  const needsState = controlledPage !== null || on(state, "report");
  /*
   * The empty branch is shown by declaring no items at all, which is what the
   * component actually reads — an `items={[]}` next to a full NOTES list would be
   * a demo that lies about its own data.
   */
  const shown = branch === "empty" ? 0 : slides;
  const decls = needsState
    ? [itemsDeclaration(shown), REACT_IMPORT, lines.join("\n")]
    : [itemsDeclaration(shown), lines.join("\n")];

  return h.snippet({ imports: ["Carousel"], decls, body: "" });
}

/** The line under the code view, in the component's own terms. */
export function hintFor(state: PlaygroundState): string {
  const facts = pageFacts(state);
  const branch = branchOf(state);
  if (branch === "loading")
    return "Every block is aria-hidden and the region says aria-busy, so a reader is told the carousel is busy and nothing about what is in it.";
  if (branch === "error-node")
    return "Your error node never reaches the screen: the component reads that prop only when it is a string, so the branch shows its own two literals and your content is dropped.";
  if (branch === "error-string")
    return "Only a string reaches the screen from that prop; the title above it stays the literal, and errorState is the only way to put your own words on this branch.";
  if (branch === "empty")
    return "No items means no track, no dots and no navigators: the key handler lived on the indicator list, so this branch has no keyboard control at all.";
  if (facts.slides < facts.numVisible)
    return "Fewer slides than the viewport holds, so the component counts no pages at all: both navigators are disabled, every navigation is a no-op, and the indicator list is still rendered — with no dot inside it.";
  if (facts.autoplay > 0)
    return facts.circular
      ? `Autoplay implies circular: the track carries ${facts.numVisible} clones per end and data-circular is set although you never passed circular — and the first click, swipe or dot ends autoplay for the lifetime of the component.`
      : "Autoplay is on, so the track announces itself as a polite live region; it cannot advance, though, because there is nowhere to go, and its clone requirement — more slides than the viewport holds — is not met.";
  if (controlled(state))
    return "page is set, so the carousel is controlled: the clone wrap never runs, because that animation sits behind an if (!isControlled) guard, and only your state moves the track.";
  if (state.showIndicators === false && state.showNavigators === false)
    return "No dots and no buttons: nothing on this carousel can be reached or activated by keyboard, and the track itself has no key handler.";
  if (state.showIndicators === false)
    return "The dots were the only key handler on this component, so the navigator buttons are now the entire keyboard route to another page.";
  return "The indicator dots are a roving tab stop: ArrowLeft and ArrowRight (the other pair, vertically) move it, Home and End jump to the ends, and Tab is prevented so focus lands back on the page shown.";
}
