/**
 * The Carousel playground's shared world: the stage's own vocabulary, the copy it
 * shows, the four API tables, the keyboard rows, and the list of things the
 * component says in English without asking anybody.
 *
 * Four claims hold this page together, and every one of them is readable off the
 * rendered stage rather than off a docstring:
 *
 * 1. `autoplayInterval` switches on `circular` for you — `isCircular` is
 *    `(circular || autoplayInterval > 0) && len > nv`, so the clones arrive and
 *    `data-circular` says yes to a prop you never set.
 * 2. One manual navigation pauses autoplay *for the lifetime of the component*:
 *    `commit` calls `setPaused(true)` and nothing in the file ever lifts it.
 * 3. The `aria-live` on the track is `off` unless autoplay is running, so pages
 *    changed by hand announce nothing at all.
 * 4. `error` given a node is never rendered: only `typeof error === "string"`
 *    reaches the screen; anything else collapses to the literal
 *    "An unexpected error occurred."
 */
import { createElement, type ReactNode } from "react";
import { HueSwatches } from "../../shared/HueControl";
import type { TrueColor } from "@cjlapao/ui-kit";
import type { PlaygroundControlContext } from "../../shared/playground";
import type { PropDoc } from "../../shared/A11ySections";

/* ── stage vocabulary ─────────────────────────────────────────────────────── */

export const STAGE_CLASS = "kit-docs-carousel-stage";

export const ROOT_ATTR = "data-cr-root";
export const FRAME_ATTR = "data-cr-frame";
export const CHROME_ATTR = "data-cr-chrome";
export const CAPTION_ATTR = "data-cr-caption";
export const CAROUSEL_ATTR = "data-cr-carousel";
export const SLIDE_ATTR = "data-cr-slide";
export const PREV_ATTR = "data-cr-prev";
export const NEXT_ATTR = "data-cr-next";
export const SWIPE_ATTR = "data-cr-swipe";
export const RESET_ATTR = "data-cr-reset";

export const PAGE_REPORT = "data-cr-page";
export const LIVE_REPORT = "data-cr-live";
export const DOTS_REPORT = "data-cr-dots";
export const GROUPS_REPORT = "data-cr-groups";
export const CLONES_REPORT = "data-cr-clones";
export const NAV_REPORT = "data-cr-nav";
export const STATE_REPORT = "data-cr-state";
export const SHIFT_REPORT = "data-cr-shift";
export const LOG_REPORT = "data-cr-log";

export const SELECTORS = {
  root: `[${ROOT_ATTR}]`,
  frame: `[${FRAME_ATTR}]`,
  chrome: `[${CHROME_ATTR}]`,
  caption: `[${CAPTION_ATTR}]`,
  carousel: `[${CAROUSEL_ATTR}]`,
  slide: `[${SLIDE_ATTR}]`,
  prev: `[${PREV_ATTR}]`,
  next: `[${NEXT_ATTR}]`,
  swipe: `[${SWIPE_ATTR}]`,
  reset: `[${RESET_ATTR}]`,
};

/* ── the copy the stage speaks ────────────────────────────────────────────── */

export const STRIP_CAPTION = "Onboarding · release 2.14";
export const HEADLINE = "What changed this quarter";
export const SUBHEAD = "A tour the app does not own: the carousel brings its own words.";
export const LIST_CAPTION = "Shipped this week";

export const CHROME_PREV = "Back";
export const CHROME_NEXT = "Forward";
export const CHROME_SWIPE = "Swipe left";
export const CHROME_RESET = "Start over";
export const CHROME_CAPTION = "The app’s own controls, pressing the real buttons";

export const STAGE_HINT =
  "The report below is read out of the rendered carousel, not out of the knobs: which dot holds the tab stop, whether the track is a live region, and how many clone divs are sitting in it.";

export interface SlideCopy {
  title: string;
  body: string;
  image: string;
}

/** Eight slides: enough that `numVisible` and `numScroll` have somewhere to go. */
export const SLIDES: SlideCopy[] = [
  {
    title: "Paged panel keeps its footing",
    body: "A page that empties mid-fetch now stays on the page it was on instead of jumping to the first.",
    image: "notes/paged-panel.png",
  },
  {
    title: "Carousels announce themselves",
    body: "Every slide is a group named Slide n of m, and the off-window ones are hidden rather than removed.",
    image: "notes/slide-groups.png",
  },
  {
    title: "Swipes are touch, and only touch",
    body: "A pointer that is not a finger never starts a swipe, so a mouse drag still scrolls the page behind.",
    image: "notes/swipe.png",
  },
  {
    title: "The snap is invisible on purpose",
    body: "Clones carry the same content as the items they stand for, so the re-anchor after 500ms is not seen.",
    image: "notes/wrap.png",
  },
  {
    title: "Autoplay is a one-way door",
    body: "The first manual navigation pauses it, and the component has no way to start it again.",
    image: "notes/autoplay.png",
  },
  {
    title: "Vertical is a real orientation",
    body: "Height comes from viewportHeight, and the indicator list answers the other pair of arrow keys.",
    image: "notes/vertical.png",
  },
  {
    title: "Empty is a branch, not a blank",
    body: "No items means an EmptyState, no track, no dots and no navigators — header and footer survive.",
    image: "notes/empty.png",
  },
  {
    title: "A skeleton shaped like the answer",
    body: "While loading, every block is aria-hidden and the region says aria-busy.",
    image: "notes/skeleton.png",
  },
];

export const SLIDE_KICKER = "Release note";

/* ── the words the component owns but does not translate ──────────────────── */

export const REGION_LABEL_DEFAULT = "Carousel";
export const PREV_LABEL_DEFAULT = "Previous page";
export const NEXT_LABEL_DEFAULT = "Next page";
export const EMPTY_MESSAGE_DEFAULT = "No items to display.";
export const ERROR_TITLE_LITERAL = "Something went wrong";
export const ERROR_SUBTITLE_LITERAL = "An unexpected error occurred.";
/** What the playground passes as `error`, in both of its shapes. */
export const ERROR_MESSAGE = "The release service is not answering.";
export const LOADING_STATE_TEXT = "Warming the release notes…";
export const ERROR_STATE_TEXT = "The release service did not answer.";
export const SLIDES_LIST_LABEL = "Slides";

/** Where each of those lives in the source, and what an app can do about it. */
export const CAROUSEL_COPY: { text: string; where: string; note: string }[] = [
  {
    text: `"${SLIDES_LIST_LABEL}"`,
    where: "the indicator list’s aria-label",
    note:
      "a bare attribute, not a prop — an app cannot rename the list the dots live in",
  },
  {
    text: "`Slide ${index + 1} of ${len}`",
    where: "every slide’s aria-label, beside role=group",
    note:
      "built in place with no prop in front of it, so the counting a reader hears is English counting",
  },
  {
    text: "`Page ${i + 1}`",
    where: "every indicator dot’s aria-label",
    note:
      "the dot’s only name, and the one label on this component with no prop and no default to override",
  },
  {
    text: `"${ERROR_TITLE_LITERAL}"`,
    where: "the error branch’s EmptyState title",
    note:
      "the same sentence kit.pagedpanel.error already holds for PagedPanel and kit.splitview.errorTitle holds for SplitView, while this file never asks the dictionary",
  },
  {
    text: `"${ERROR_SUBTITLE_LITERAL}"`,
    where: "the error branch’s subtitle, when error is not a string",
    note:
      "verbatim what kit.splitview.errorSubtitle already carries, and the only exit is to replace the whole state with errorState",
  },
  {
    text: `"${EMPTY_MESSAGE_DEFAULT}"`,
    where: "emptyMessage’s default, printed by the empty branch",
    note:
      "a prop default, so at least an app can hand it a translated sentence — the three above it cannot",
  },
];

/** The snippet the Internationalization topic shows: the file, and what it does not import. */
export const LITERALS_CODE = [
  "// Carousel.tsx — the whole of its vocabulary machinery:",
  'import { ORIENTATIONS, TRUE_COLORS } from "../theme/Theme";',
  'import { useIconRenderer } from "../contexts/IconContext";',
  'import EmptyState from "./EmptyState";',
  "",
  "// No useI18n, no t(). And meanwhile, in the built-in catalogs:",
  'kit.pagedpanel.previousPage  // "Previous page" — what prevLabel defaults to',
  'kit.pagedpanel.nextPage       // "Next page" — what nextLabel defaults to',
  'kit.pagedpanel.error          // "Something went wrong"',
  'kit.splitview.errorSubtitle   // "An unexpected error occurred."',
  "",
  'aria-label="Slides"',
  "aria-label={`Page ${i + 1}`}",
  "aria-label={`Slide ${index + 1} of ${len}`}",
].join("\n");

/* ── what the stage reads back out of the DOM ─────────────────────────────── */

export interface StageFacts {
  /** The region's accessible name. */
  region: string;
  regionRole: string;
  /** `data-orientation`, `data-color`, `data-circular`, straight off the root. */
  orientation: string;
  color: string;
  circular: string;
  /** The track's `aria-live`. */
  live: string;
  /** How far the track has been shifted, as its inline transform. */
  transform: string;
  /** Indicator dots, and which two roles they hold. */
  dots: number;
  dotCurrent: number;
  dotStop: number;
  dotLabel: string;
  listLabel: string;
  /** Slides: how many groups, how many hidden, how many flagged active. */
  groups: number;
  groupsHidden: number;
  active: number;
  firstGroupLabel: string;
  /** Clone divs and the total child count of the track. */
  clones: number;
  trackChildren: number;
  /** Navigators: labels and disabled states. */
  prevLabel: string;
  nextLabel: string;
  prevDisabled: string;
  nextDisabled: string;
  /** The three replacement branches. */
  skeleton: number;
  busy: string;
  /** The heading of whichever replacement branch is showing, if any. */
  state: string;
}

export const EMPTY_FACTS: StageFacts = {
  region: "",
  regionRole: "",
  orientation: "",
  color: "",
  circular: "",
  live: "",
  transform: "",
  dots: 0,
  dotCurrent: -1,
  dotStop: -1,
  dotLabel: "",
  listLabel: "",
  groups: 0,
  groupsHidden: 0,
  active: 0,
  firstGroupLabel: "",
  clones: 0,
  trackChildren: 0,
  prevLabel: "",
  nextLabel: "",
  prevDisabled: "",
  nextDisabled: "",
  skeleton: 0,
  busy: "",
  state: "",
};

/**
 * Read the carousel the way a reader’s AT would: by attributes, not by props.
 * Everything here has to survive a rewrite of the component that keeps the
 * attributes, and nothing here is allowed to consult the knobs.
 */
export function stageFactsOf(root: Element): StageFacts {
  const carousel = root.querySelector(`[${CAROUSEL_ATTR}]`);
  if (!carousel) return EMPTY_FACTS;

  const track = carousel.querySelector<HTMLElement>("[aria-live]");
  const children = track ? Array.from(track.children) : [];
  const groups = children.filter((el) => el.hasAttribute("role"));
  const clones = children.filter(
    (el) => el.getAttribute("aria-hidden") === "true" && !el.hasAttribute("role"),
  );
  const dots = Array.from(carousel.querySelectorAll<HTMLButtonElement>('ul[aria-label] button'));
  const navigators = Array.from(
    carousel.querySelectorAll<HTMLButtonElement>("button[aria-label]"),
  ).filter((button) => !dots.includes(button));

  // `EmptyState` renders its title as a plain paragraph carrying the same
  // `font-semibold` token, and no slide on this stage uses that class.
  const stateHeading = carousel.querySelector("p.font-semibold")?.textContent?.trim() ?? "";

  return {
    region: carousel.getAttribute("aria-label") ?? "",
    regionRole: carousel.getAttribute("role") ?? "",
    orientation: carousel.getAttribute("data-orientation") ?? "",
    color: carousel.getAttribute("data-color") ?? "",
    circular: carousel.hasAttribute("data-circular") ? "present" : "",
    live: track?.getAttribute("aria-live") ?? "",
    transform: track?.style.transform ?? "",
    dots: dots.length,
    dotCurrent: dots.findIndex((dot) => dot.getAttribute("aria-current") === "page"),
    dotStop: dots.findIndex((dot) => dot.getAttribute("tabindex") === "0"),
    dotLabel: dots[0]?.getAttribute("aria-label") ?? "",
    listLabel: carousel.querySelector("ul[aria-label]")?.getAttribute("aria-label") ?? "",
    groups: groups.length,
    groupsHidden: groups.filter((el) => el.getAttribute("aria-hidden") === "true").length,
    active: groups.filter((el) => el.hasAttribute("data-carousel-active")).length,
    firstGroupLabel: groups[0]?.getAttribute("aria-label") ?? "",
    clones: clones.length,
    trackChildren: children.length,
    prevLabel: navigators[0]?.getAttribute("aria-label") ?? "",
    nextLabel: navigators[1]?.getAttribute("aria-label") ?? "",
    prevDisabled: navigators[0]?.hasAttribute("disabled") ? "disabled" : "",
    nextDisabled: navigators[1]?.hasAttribute("disabled") ? "disabled" : "",
    skeleton: carousel.querySelectorAll(".animate-pulse").length,
    busy: carousel.getAttribute("aria-busy") ?? "",
    state: stateHeading,
  };
}

/** The one honest sentence under the carousel, built only from read-back facts. */
export function captionOf(
  facts: StageFacts,
  options: {
    branch: "content" | "loading" | "error-string" | "error-node" | "empty";
    autoplay: boolean;
    circular: boolean;
  },
): string {
  if (options.branch === "loading")
    return `The skeleton is showing: ${facts.skeleton} aria-hidden blocks, and the region says aria-busy="${facts.busy}", so a reader is told the carousel is busy and nothing about what is in it.`;
  if (options.branch === "error-string" || options.branch === "error-node")
    return options.branch === "error-string"
      ? `The error branch is showing: “${facts.state}” is the subtitle your string became, over the literal title “${ERROR_TITLE_LITERAL}”.`
      : `The error branch is showing, and your node is nowhere in it: the component only reads a string, so the subtitle is the literal “${ERROR_SUBTITLE_LITERAL}” and the title the literal “${ERROR_TITLE_LITERAL}”.`;
  if (options.branch === "empty")
    return `No items: the track, the ${facts.dots} dots and both navigators were replaced by an empty state that says “${facts.state}” — a plain div with two paragraphs, and only your header and footer kept from the carousel.`;

  const page =
    facts.dotCurrent >= 0
      ? `page ${facts.dotCurrent + 1} of ${facts.dots}`
      : `${facts.dots} pages, none marked current`;
  const stop =
    facts.dotStop >= 0
      ? `the dot named “${facts.dotLabel}” holds the only tab stop`
      : "no dot is in the tab order";
  const clones =
    facts.clones > 0
      ? `${facts.clones} clone divs sit in the track with aria-hidden, so the DOM holds ${facts.trackChildren} children for ${facts.groups} slides`
      : `the track holds exactly the ${facts.groups} slides, ${facts.groupsHidden} of them aria-hidden`;
  const live = options.autoplay
    ? "the track is a polite live region, because autoplay is running"
    : "the track is aria-live=off, so a page you change by hand is announced to nobody";
  const circular = options.circular && !facts.circular
    ? " — and circular is on without data-circular, because there is nowhere to wrap to"
    : facts.circular
      ? ` — data-circular is present${options.circular ? "" : " although you never asked for circular, because autoplay implies it"}`
      : "";
  return `${page}: ${stop}; ${clones}; ${live}${circular}.`;
}

/* ── the API, in four tables ──────────────────────────────────────────────── */

const ITEMS = "items";

export const CAROUSEL_CONTENT_PROPS: PropDoc[] = [
  {
    name: ITEMS,
    type: "readonly T[]",
    description:
      "Required, and the only thing that decides whether there is a carousel at all: an empty array swaps the track, the dots and the navigators for an EmptyState. Length also feeds the page count, so fewer items than numVisible means no pages, which means every control is disabled.",
  },
  {
    name: "renderItem",
    type: "(item: T, index: number) => ReactNode",
    description:
      "How an item becomes pixels. Omit it and the items are used as nodes as they stand — which is why an array of ready-made divs works and an array of objects renders nothing.",
  },
  {
    name: "header",
    type: "ReactNode",
    description:
      "Above the track. It survives every branch, so it is the one place a title is still read when the carousel is loading, errored or empty.",
  },
  {
    name: "footer",
    type: "ReactNode",
    description:
      "Below the indicators, and the only content rendered in all four branches besides the header.",
  },
];

export const CAROUSEL_PAGING_PROPS: PropDoc[] = [
  {
    name: "page",
    type: "number",
    description:
      "Any value at all makes the carousel controlled — the check is page !== undefined, so page={0} counts. From then on only your state moves it, and the circular wrap animation stops running, because the clone dance is behind an if (!isControlled) guard.",
  },
  {
    name: "defaultPage",
    type: "number",
    default: "0",
    description:
      "Where an uncontrolled carousel starts, clamped to the last page at mount and never read again.",
  },
  {
    name: "onPageChange",
    type: "(page: number) => void",
    description:
      "Fired by navigators, dots, swipes and autoplay alike, in both modes: an uncontrolled carousel reports what it just did to itself.",
  },
  {
    name: "numVisible",
    type: "number",
    default: "1",
    description:
      "How many items fill the viewport at once. Floored and clamped to at least 1, and each item gets flex: 0 0 100/numVisible% — so items are sized by percentage, not measured.",
  },
  {
    name: "numScroll",
    type: "number",
    default: "1",
    description:
      "How many items one navigation advances, and the divisor in the page count, which is ceil((len − numVisible) / numScroll) + 1.",
  },
  {
    name: "responsiveOptions",
    type: "CarouselResponsiveOption[]",
    description:
      "Per-breakpoint overrides, sorted ascending and matched with the first breakpoint that is at least the window width. The resize listener only exists while this array is non-empty, and a server render sees width 0 — which matches the smallest breakpoint you gave.",
  },
  {
    name: "circular",
    type: "boolean",
    default: "false",
    description:
      "Navigating past either end flows through clones and wraps. Only really on when there is somewhere to go: isCircular is (circular || autoplayInterval > 0) && len > numVisible, and it is also what puts data-circular on the root. The clones go through renderItem as well, and are handed the index of their place in the clone slice rather than the item's own — so a slide that prints its index lies inside the clones.",
  },
  {
    name: "autoplayInterval",
    type: "number",
    default: "0",
    description:
      "Milliseconds between automatic advances; 0 is off. Turning it on implies circular, turns the track into a polite live region, and stops being available the moment a reader touches anything — a manual navigation pauses it for the component’s lifetime.",
  },
];

export const CAROUSEL_CHROME_PROPS: PropDoc[] = [
  {
    name: "showNavigators",
    type: "boolean",
    default: "true",
    description:
      "Two real buttons with type=button, positioned over the track horizontally and stacked above and below it vertically. Switch them off together with the indicators and the carousel has no keyboard control left at all.",
  },
  {
    name: "showIndicators",
    type: "boolean",
    default: "true",
    description:
      "One button per page, named Page n, with aria-current=page on the one shown and a roving tabindex across the rest. The list is rendered whenever this is on, so a carousel with a single page still gets a dot — and one with no pages at all still gets an empty list. The key handler lives on the list, which is the only place on this component that reads a key.",
  },
  {
    name: "orientation",
    type: "CarouselOrientation",
    default: '"horizontal"',
    description:
      "vertical turns the row into a column, moves the navigators out of the absolute corners into the flow, and swaps which pair of arrow keys the indicators answer.",
  },
  {
    name: "viewportHeight",
    type: "string | number",
    default: '"300px"',
    description:
      "Only consulted vertically — a number becomes px. Horizontally the viewport is whatever the slides’ own height is.",
  },
  {
    name: "color",
    type: "TrueColor",
    default: '"blue"',
    description:
      "Tints the active dot, the navigators’ hover and both focus rings through a class table generated from the shared TrueColor list, and lands on the root as data-color. It is not a surface tone: an unknown name paints blue, because the lookup falls back to blue — while data-color still reports the word you passed.",
  },
  {
    name: "gap",
    type: "number",
    default: "8",
    description:
      "Space between slides in px, applied as half-gap padding on each item — so the first and last slide carry half of it against the viewport edge too.",
  },
  {
    name: "ariaLabel",
    type: "string",
    default: '"Carousel"',
    description:
      "The region’s accessible name. The root is a role=region, so this is what a reader announces when it lands on the whole carousel.",
  },
  {
    name: "prevLabel",
    type: "string",
    default: '"Previous page"',
    description:
      "The previous button’s accessible name. Overridable, unlike the dot and slide labels — and the exact string kit.pagedpanel.previousPage already holds for PagedPanel.",
  },
  {
    name: "nextLabel",
    type: "string",
    default: '"Next page"',
    description:
      "The next button’s accessible name, and the twin of prevLabel: the same sentence kit.pagedpanel.nextPage carries, asked for here as a literal.",
  },
];

export const CAROUSEL_STATE_PROPS: PropDoc[] = [
  {
    name: "loading",
    type: "boolean",
    default: "false",
    description:
      "Replaces everything but the header and footer with a skeleton shaped like the real thing: numVisible blocks, the same gap, a chip where each navigator sits and a row of fake dots. Every one of them is aria-hidden and the region carries aria-busy. The fake dots number numVisible, not the number of pages it is about to show.",
  },
  {
    name: "loadingState",
    type: "ReactNode",
    description:
      "Your own skeleton. If you write one, put aria-hidden on it: the component’s own does that, and a bare spinner would be read as content.",
  },
  {
    name: "error",
    type: "ReactNode | null",
    description:
      "Any truthy value switches to the error branch, but only a string is displayed: the subtitle comes from a ternary on typeof error, so a node you passed is dropped on the floor and the generic sentence is shown where your content should be.",
  },
  {
    name: "errorState",
    type: "ReactNode",
    description:
      "The only way to put your own words on the error branch. It replaces the EmptyState entirely, including its icon and its rose tone.",
  },
  {
    name: "emptyMessage",
    type: "string",
    default: '"No items to display."',
    description:
      "The empty state’s title when items is empty. A prop, so it can at least be translated — and it becomes the title of an EmptyState whose icon is fixed to ViewGrid.",
  },
  {
    name: "emptyState",
    type: "ReactNode",
    description:
      "Replaces the empty state entirely. Note what that branch already removes: no track, no dots, no navigators, and both of the arrows’ key handlers with them.",
  },
];

/* ── the keyboard, as it is actually wired ────────────────────────────────── */

export const CAROUSEL_KEYS: { keys: string[]; action: string }[] = [
  {
    keys: ["ArrowRight"],
    action:
      "Moves the indicator rove to the next dot and focuses it, while a dot has focus. This is the forward key in both orientations — the pair never swaps, and the default is prevented so the page behind does not move.",
  },
  {
    keys: ["ArrowLeft"],
    action:
      "Moves the indicator rove to the previous dot and focuses it, while a dot has focus — the backward key in both orientations, and a second key press past the last dot is clamped, not wrapped.",
  },
  {
    keys: ["ArrowDown"],
    action:
      "A second forward key, but only in a vertical layout: the handler adds this pair to the first one rather than replacing it. In a horizontal layout the key is swallowed instead, so the page behind cannot scroll while a dot holds focus.",
  },
  {
    keys: ["ArrowUp"],
    action:
      "The partner of ArrowDown — a second backward key in a vertical layout, swallowed in a horizontal one. PageUp and PageDown are swallowed in both orientations.",
  },
  {
    keys: ["Home"],
    action: "Focuses the first dot, without changing the page.",
  },
  {
    keys: ["End"],
    action: "Focuses the last dot, without changing the page.",
  },
  {
    keys: ["Tab"],
    action:
      "Prevented on the indicator list: focus jumps to the dot of the page currently shown, so tabbing away and back lands where the reader left the carousel.",
  },
  {
    keys: ["Enter", "Space"],
    action:
      "Activate the focused dot, and both navigators — all three are real buttons, so this comes from the browser and there is no handler in this file to add a key to.",
  },
];

export const CAROUSEL_KEYLESS: { keys: string[]; action: string }[] = [
  {
    keys: ["—"],
    action:
      "There is no key for the track, the region or a slide: no Escape to close anything, no PageUp or PageDown to jump a page in horizontal layouts, and no key at all once showIndicators is off — which leaves the navigator buttons as the only keyboard route to another page.",
  },
];

/* ── verbatim source, so the page can quote rather than paraphrase ─────────── */

export const LITERALS_EXCERPTS: string[] = [
  'const TRANSITION_MS = 500;',
  'const SWIPE_THRESHOLD = 20;',
  'const isCircular = (circular || autoplayInterval > 0) && len > nv;',
  'const isControlled = page !== undefined;',
  'const [paused, setPaused] = useState(false);',
  'if (source === "manual") setPaused(true);',
  'aria-live={autoplayInterval > 0 ? "polite" : "off"}',
  'role="region"',
  'aria-busy={loading || undefined}',
  'aria-hidden="true"',
  'key={`tail-clone-${index}`}',
  'role="group"',
  'aria-label={`Slide ${index + 1} of ${len}`}',
  'aria-hidden={!visibleSet.has(index) || undefined}',
  'data-carousel-active={visibleSet.has(index) || undefined}',
  'aria-label="Slides"',
  'tabIndex={i === rovingIndex ? 0 : -1}',
  'aria-label={`Page ${i + 1}`}',
  'aria-current={i === safePage ? "page" : undefined}',
  'if (key === "Tab") {',
  'const forward = key === "ArrowRight" || (isVertical && key === "ArrowDown");',
  'const backward = key === "ArrowLeft" || (isVertical && key === "ArrowUp");',
  'if (event.pointerType !== "touch") return;',
  'if (Math.abs(delta) <= SWIPE_THRESHOLD) return;',
  'title="Something went wrong"',
  'typeof error === "string"',
  '"An unexpected error occurred."',
  'emptyState ?? <EmptyState icon="ViewGrid" title={emptyMessage} />',
];

/** The theme lines the option lists are derived from. */
export const THEME_EXCERPTS: string[] = [
  "export const ORIENTATIONS = [\"horizontal\", \"vertical\"] as const;",
  "export const TRUE_COLORS = [",
];

/** The catalog lines the i18n topic points at. */
export const CATALOG_EXCERPTS: string[] = [
  'previousPage: "Previous page",',
  'nextPage: "Next page",',
  'error: "Something went wrong",',
  'errorSubtitle: "An unexpected error occurred.",',
];

/* ── the colour control ───────────────────────────────────────────────────── */

/**
 * `color` is a `TrueColor` with a default of the component's own, so the swatch
 * row's "leave it out" button has to say what leaving it out means here.
 */
export const COLOR_CONTROL = ({ state, set }: PlaygroundControlContext): ReactNode =>
  createElement(HueSwatches, {
    value: (String(state.color ?? "blue") || "blue") as TrueColor,
    autoLabel: "Blue — the component’s own default",
    onSelect: (tone?: TrueColor) => set("color", tone ?? "blue"),
  });
