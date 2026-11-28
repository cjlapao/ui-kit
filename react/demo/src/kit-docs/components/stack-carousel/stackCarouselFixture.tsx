/*
 * Everything the Stack Carousel page and its tests need from the component's
 * own words. Each literal below is either copied out of
 * `react/src/components/StackCarousel.tsx` verbatim, or is documentation copy
 * this page owns — and the tests tell the two apart by reading the source.
 */

import { Button, CustomIcon } from "@cjlapao/ui-kit";
import { SurfaceToneSwatches } from "../../shared/SurfaceToneControl";
import type { SurfaceTone } from "@cjlapao/ui-kit";
import type { PropDoc } from "../../shared/A11ySections";
import type { PlaygroundControlContext } from "../../shared/playground";

/* ── stage attributes ─────────────────────────────────────────────────────── */

export const ROOT_ATTR = "data-sc-root";
export const FRAME_ATTR = "data-sc-frame";
export const CHROME_ATTR = "data-sc-chrome";
export const CAPTION_ATTR = "data-sc-caption";
export const DECK_ATTR = "data-sc-deck";
export const JUMP_ATTR = "data-sc-jump";
export const EXPAND_ATTR = "data-sc-expand";
export const WHEEL_ATTR = "data-sc-wheel";
export const SWIPE_ATTR = "data-sc-swipe";
export const RESET_ATTR = "data-sc-reset";
export const REPORT_ATTR = "data-sc-report";
export const FACT_ATTR = "data-sc-fact";
export const STAGE_CLASS = "kit-docs-stack-carousel-stage";

/** The component's own hooks, read by the stage's observer, never rewritten. */
export const TRACK_ATTR = "data-stack-carousel-track";
export const RANK_ATTR = "data-stack-rank";
export const EXPANDED_ATTR = "data-expanded";

/* ── report ids ───────────────────────────────────────────────────────────── */

export const ACTIVE_REPORT = "active";
export const RANKS_REPORT = "ranks";
export const PEEK_REPORT = "peek";
export const INERT_REPORT = "inert";
export const LIVE_REPORT = "live";
export const REGION_REPORT = "region";
export const NAVS_REPORT = "navs";
export const GESTURE_REPORT = "gesture";
export const STATE_REPORT = "state";

export const SELECTORS = {
  root: `[${ROOT_ATTR}]`,
  frame: `[${FRAME_ATTR}]`,
  deck: `[${DECK_ATTR}]`,
  report: `[${REPORT_ATTR}]`,
} as const;

/* ── the app the deck sits inside ─────────────────────────────────────────── */

export const STRIP_CAPTION = "Sprint 41 · review deck";
export const HEADLINE = "One card at a time";
export const SUBHEAD =
  "Five cards in a deck. The one in front is the only one you can reach; the two behind it are here to be pulled forward.";

export const CHROME_EXPAND = "Consumer button";
export const CHROME_SWIPE_UP = "Swipe up";
export const CHROME_SWIPE_DOWN = "Swipe down";
export const CHROME_WHEEL_UP = "Wheel up";
export const CHROME_WHEEL_DOWN = "Wheel down";
export const CHROME_RESET = "Start over";
export const CHROME_JUMP = "item";
export const CHROME_CAPTION = "The deck below is the real component; these buttons are the app around it.";

export const STAGE_HINT =
  "The card in front is the only one that is not inert, and the deck only answers arrow keys while the deck itself — not a card button — holds focus.";

/* ── the deck's data ──────────────────────────────────────────────────────── */

export type DeckTask = {
  id: string;
  title: string;
  description: string;
  extra?: string;
  icon: string;
};

export const DECK: DeckTask[] = [
  {
    id: "review",
    title: "Review the workspace",
    description: "Three files are ready for your review. Open the diff before approving the next step.",
    icon: "Folder",
  },
  {
    id: "build",
    title: "Build completed",
    description: "The production build passed and the preview is ready.",
    icon: "Verified",
  },
  {
    id: "survey",
    title: "Survey findings",
    description: "The team found two opportunities to simplify onboarding.",
    extra:
      "Keep the project context visible while you compare the suggestions. This card is taller to demonstrate how the stack adjusts to its active content.",
    icon: "Search",
  },
  {
    id: "release",
    title: "Prepare the release",
    description: "Check the release notes and choose a deployment window.",
    icon: "Rocket",
  },
  {
    id: "archive",
    title: "Archive completed work",
    description: "Everything is saved. Your workspace is ready for the next project.",
    icon: "Library",
  },
];

export const CARD_REVIEW_ON = "Details reviewed";
export const CARD_REVIEW_OFF = "Review details";
export const CARD_INPUT_LABEL = "Comment on this card";

/**
 * The card body the playground renders. The button is the point: a card that
 * is not in front is `inert`, so its button cannot be clicked or tabbed to,
 * and the deck measures the height of this one card to size every layer.
 */
export function DeckCard({ task, holdsInput }: { task: DeckTask; holdsInput?: boolean }) {
  return (
    <div className="flex items-start gap-3">
      <CustomIcon icon={task.icon} tone="blue" size="sm" className="mt-0.5" />
      <div className="min-w-0 flex-1 space-y-3">
        <h3 className="text-sm font-semibold">{task.title}</h3>
        <p className="text-sm leading-6 opacity-80">{task.description}</p>
        {task.extra ? <p className="text-sm leading-6 opacity-80">{task.extra}</p> : null}
        {holdsInput ? (
          <input
            type="text"
            aria-label={CARD_INPUT_LABEL}
            placeholder="Type here and try the wheel"
            className="w-full rounded-md border border-neutral-300 bg-transparent px-2 py-1 text-xs dark:border-neutral-700"
          />
        ) : null}
        <Button size="xs" variant="outline">
          {CARD_REVIEW_OFF}
        </Button>
      </div>
    </div>
  );
}

/* ── the words the component says for itself ──────────────────────────────── */

export const REGION_LABEL_DEFAULT = "Card stack";
export const PREV_LABEL_DEFAULT = "Previous item";
export const NEXT_LABEL_DEFAULT = "Next item";
export const EXPAND_LABEL_DEFAULT = "Expand stack";
export const COLLAPSE_LABEL_DEFAULT = "Collapse stack";
export const EMPTY_STATE_DEFAULT = "No items to display.";
export const ITEM_LABEL_PREFIX = "Item";
export const PEEK_LABEL_PREFIX = "Show";
export const EMPTY_STATE_CUSTOM = "Nothing is queued for this sprint.";

/**
 * The six strings a reader of this component hears that no dictionary is asked
 * about, where they come from, and who else — nobody — translates them.
 */
export const STACK_COPY: { text: string; where: string; note: string }[] = [
  {
    text: `"${REGION_LABEL_DEFAULT}"`,
    where: "the region’s aria-label, from the prop default",
    note:
      "an app can hand its own language to `ariaLabel`, so this one is translatable by the caller",
  },
  {
    text: `"${PREV_LABEL_DEFAULT}"`,
    where: "the first navigator’s aria-label, from the prop default",
    note:
      "renamable with `previousLabel`; no built-in catalog holds the phrase, so nothing localises it for you",
  },
  {
    text: `"${NEXT_LABEL_DEFAULT}"`,
    where: "the second navigator’s aria-label, from the prop default",
    note:
      "renamable with `nextLabel`, and the same absence applies — there is no key to translate",
  },
  {
    text: `"${EXPAND_LABEL_DEFAULT}"`,
    where: "the expand button’s label, from the prop default",
    note:
      "renamable with `expandLabel`, and it is the button a keyboard user depends on when hover is off",
  },
  {
    text: `"${COLLAPSE_LABEL_DEFAULT}"`,
    where: "the same button once the deck has opened, from the prop default",
    note:
      "renamable with `collapseLabel`; the button swaps one for the other with no dictionary involved",
  },
  {
    text: `\`${ITEM_LABEL_PREFIX} \${i + 1}\``,
    where: "the fallback for every item name, used by the status line and the peek buttons",
    note:
      "only `getItemLabel` can change it; the template is built in the file with no dictionary in sight",
  },
  {
    text: `\`${PEEK_LABEL_PREFIX} \${label(i)}\``,
    where: "each peeking card’s own button, which is how a keyboard user promotes it",
    note:
      "the word before the name is fixed here, so `getItemLabel` renames the card but never the verb",
  },
  {
    text: `"${EMPTY_STATE_DEFAULT}"`,
    where: "emptyState’s default, printed when the items array is empty",
    note:
      "a prop default rather than a literal in the tree, so an app can replace it, but nothing in the kit translates it",
  },
];

/** The file's own words, copied out so the page can show them without paraphrase. */
export const LITERALS_CODE = `// react/src/components/StackCarousel.tsx
import Panel, { type PanelProps } from "./Panel";
import { getSurfaceCornerClass } from "../theme";

expandLabel = "Expand stack", collapseLabel = "Collapse stack",
ariaLabel = "Card stack", previousLabel = "Previous item", nextLabel = "Next item", getItemLabel,
emptyState = "No items to display.", variant = "elevated", tone: surfaceTone = "none", corner = "auto",
const label = (i: number) => getItemLabel?.(items[i], i) ?? \`Item \${i + 1}\`;
aria-label={\`Show \${label(i)}\`}
role="status" aria-live="polite" aria-atomic="true"
role="region" aria-roledescription="carousel" aria-label={ariaLabel} tabIndex={0}

// No useI18n import, no t() call, and no stackcarousel namespace in any of
// the five built-in catalogs: every sentence above is the file's own.`;

/* ── quoted source, checked against the file by the snippet test ──────────── */

export const LITERALS_EXCERPTS: string[] = [
  'ariaLabel = "Card stack", previousLabel = "Previous item", nextLabel = "Next item", getItemLabel,',
  'emptyState = "No items to display.", variant = "elevated", tone: surfaceTone = "none", corner = "auto",',
  'expandLabel = "Expand stack", collapseLabel = "Collapse stack",',
  "const label = (i: number) => getItemLabel?.(items[i], i) ?? `Item ${i + 1}`;",
  "aria-label={`Show ${label(i)}`}",
  'role="status" aria-live="polite" aria-atomic="true"',
  'role="region" aria-roledescription="carousel" aria-label={ariaLabel} tabIndex={0}',
  "const layers = Math.min(loop ? items.length : items.length - index, Math.max(1, Math.min(3, Math.trunc(visibleCount) || 1)));",
  "const offset = Math.max(0, Number.isFinite(stackOffset) ? stackOffset : 12);",
  'if (!start || !swipe || !event.changedTouches.length) return;',
  "if (Math.abs(delta) >= 35 && Math.abs(delta) > Math.abs(start.x - end.clientX)",
  "if (Math.abs(wheelDelta.current) < 24) return;",
  "if (elapsed < 160 && wheelDelta.current === Infinity) return;",
  "if (event.ctrlKey || event.metaKey || !event.deltaY || Math.abs(event.deltaX) > Math.abs(event.deltaY)",
  'if (element.matches("input, textarea, select, [contenteditable=\'true\'], [role=\'slider\'], [role=\'spinbutton\']")) return true;',
  "if (next !== null && items.length > 1) { event.preventDefault(); navigate(next); }",
  "if (event.defaultPrevented || event.target !== event.currentTarget || isExpanded) return;",
  "if (!expandable || !expandOnHover || isExpanded || event?.pointerType === \"touch\") return;",
  "data-stack-carousel-track data-expanded={isExpanded} style={{ height: !isExpanded && height ? height + Math.max(0, layers - 1) * offset : undefined }}",
  "inert={!active || undefined} aria-hidden={!active || undefined}",
  'className={!active && !leaving ? "invisible" : undefined}',
  "transform: isExpanded ? \"none\" : leaving ? \"translateY(-16px) scaleX(1.02)\" : `translateY(${rank * offset}px) scaleX(${1 - rank * 0.04})`",
  "const DURATION = 300;",
  "if (items.length < 2) return;",
  "const isExpanded = expandable && (expanded ?? internalExpanded);",
];

export const THEME_EXCERPTS: string[] = [
  'import { getSurfaceCornerClass } from "../theme";',
  'import Panel, { type PanelProps } from "./Panel";',
  "const wrap = (index: number, count: number) => count ? ((Math.trunc(index) % count) + count) % count : 0;",
  "getSurfaceCornerClass(corner)",
];

/* ── the facts the stage reports about the real component ─────────────────── */

export type StageFacts = {
  /** Text of the component's own `role="status"` span. */
  status: string;
  /** Whether that span is visually hidden with `sr-only`. */
  statusHidden: boolean;
  /** Its live-region attributes, as the file writes them. */
  live: string;
  role: string;
  atomic: string;
  /** `data-stack-rank` of every mounted card, in document order. */
  ranks: number[];
  /** aria-labels of the peeking cards' full-face buttons. */
  peek: string[];
  /** Cards whose content wrapper carries `inert`. */
  inert: number;
  /** Cards whose content wrapper carries `aria-hidden`. */
  hidden: number;
  /** Cards whose body is mounted but `invisible`. */
  invisible: number;
  /** The track's `data-expanded`, or null when the track is gone. */
  expanded: string | null;
  /** Region attributes an app can rename, and the one it cannot. */
  regionLabel: string;
  roleDescription: string;
  tabIndex: string | null;
  /** Navigator names and their disabled state, in order. */
  navigators: { label: string; disabled: boolean }[];
  /** Inline transforms, so the geometry claim is the file's, not the docs'. */
  transforms: string[];
  /** Whether the front card's own controls are reachable. */
  frontButton: boolean;
};

export const EMPTY_FACTS: StageFacts = {
  status: "",
  statusHidden: false,
  live: "",
  role: "",
  atomic: "",
  ranks: [],
  peek: [],
  inert: 0,
  hidden: 0,
  invisible: 0,
  expanded: null,
  regionLabel: "",
  roleDescription: "",
  tabIndex: null,
  navigators: [],
  transforms: [],
  frontButton: false,
};

const number = (value: string | null): number | null => {
  if (value === null) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

/** Read what the component really put in the document. */
export function stageFactsOf(root: Element | null): StageFacts {
  if (!root) return EMPTY_FACTS;
  const region = root.querySelector(`[${DECK_ATTR}] [role="region"]`) ?? null;
  const track = root.querySelector(`[${DECK_ATTR}] [${TRACK_ATTR}]`);
  const cards = track ? [...track.querySelectorAll<HTMLElement>(`[${RANK_ATTR}]`)] : [];
  const status = root.querySelector(`[${DECK_ATTR}] [role="status"]`);
  const navigatorButtons = region
    ? [...region.querySelectorAll<HTMLButtonElement>("button[aria-label]")].filter(
        (button) => button.textContent === "↑" || button.textContent === "↓",
      )
    : [];

  return {
    status: (status?.textContent ?? "").trim(),
    statusHidden: (status?.getAttribute("class") ?? "").includes("sr-only"),
    live: status?.getAttribute("aria-live") ?? "",
    role: status?.getAttribute("role") ?? "",
    atomic: status?.getAttribute("aria-atomic") ?? "",
    ranks: cards
      .map((card) => number(card.getAttribute(RANK_ATTR)))
      .filter((value): value is number => value !== null),
    peek: [
      ...new Set(
        [...(track ?? root).querySelectorAll<HTMLButtonElement>("button[aria-label]")]
          .map((button) => button.getAttribute("aria-label") ?? "")
          .filter((label) => label.startsWith(`${PEEK_LABEL_PREFIX} `)),
      ),
    ],
    inert: cards.filter((card) => card.firstElementChild?.hasAttribute("inert")).length,
    hidden: cards.filter((card) => card.firstElementChild?.getAttribute("aria-hidden") === "true").length,
    invisible: cards.filter((card) => card.querySelector('[class~="invisible"]') !== null).length,
    expanded: track?.getAttribute(EXPANDED_ATTR) ?? null,
    regionLabel: region?.getAttribute("aria-label") ?? "",
    roleDescription: region?.getAttribute("aria-roledescription") ?? "",
    tabIndex: region?.getAttribute("tabindex") ?? null,
    navigators: navigatorButtons.map((button) => ({
      label: button.getAttribute("aria-label") ?? "",
      disabled: button.disabled,
    })),
    transforms: cards.map((card) => card.style.transform ?? ""),
    frontButton: Boolean(
      cards
        .find((card) => card.getAttribute(RANK_ATTR) === "0")
        ?.querySelector("button:not([aria-label])") ?? null,
    ),
  };
}

/** One sentence per shape the deck can be in, all of it read from the DOM. */
export function captionOf(facts: StageFacts, knobs: { loop: boolean; wheel: boolean; swipe: boolean }): string {
  if (facts.ranks.length === 0) {
    return "The items array is empty, so there is no track, no status line and no navigator — just the emptyState.";
  }
  if (facts.expanded === "true") {
    return `Expanded: ${facts.ranks.length} cards are stacked in the flow, none of them inert, and the deck no longer answers arrow keys, wheel or swipe.`;
  }
  const parts = [
    `${facts.ranks.filter((rank) => rank >= 0).length} of them are layers you can see, ${facts.inert} carry inert and aria-hidden, and ${facts.peek.length} are reachable only through their own “${PEEK_LABEL_PREFIX} …” button.`,
  ];
  if (facts.ranks.includes(-1)) {
    parts.push(
      "One card sits at rank −1: the front card that just left, held in the tree so it can animate out.",
    );
  }
  if (!knobs.wheel) {
    parts.push("Wheel navigation is off, and the file keeps the hover timer wired anyway.");
  }
  if (!knobs.swipe) {
    parts.push("Swipes are off, so a touch drag scrolls the page instead of the deck.");
  }
  if (facts.navigators.length === 0) {
    parts.push("There is no navigator row, so the status line is the only thing telling anyone where the deck is.");
  } else if (facts.navigators.some((navigator) => navigator.disabled)) {
    parts.push(`An end of a finite deck disables its navigator — ${knobs.loop ? "which loop would not have" : "because loop is off"}.`);
  }
  if (facts.statusHidden) {
    parts.push("The status line is visually hidden but still a polite live region, which is what the prop comment promises.");
  }
  return `${facts.status} — ${parts.join(" ")}`;
}

/* ── the API, in five tables ──────────────────────────────────────────────── */

const ITEMS = "items";

export const STACK_DECK_PROPS: PropDoc[] = [
  {
    name: ITEMS,
    type: "readonly T[]",
    description:
      "Required, and the only thing that decides whether there is a deck at all: an empty array replaces the track, the status line and the navigators with emptyState. Length also gates navigation, because navigate returns early while there are fewer than two items.",
  },
  {
    name: "renderItem",
    type: "(item: T, index: number) => ReactNode",
    description:
      "Called for every mounted card, including the one that has just left. Without it the item is rendered as a node, which is fine for markup and useless for data.",
  },
  {
    name: "getItemKey",
    type: "(item: T, index: number) => Key",
    description:
      "Falls back to the array index. A stable key is what keeps the front card's own state — an open field, a toggled button — through a rotation, because the card that leaves and the card that arrives are different positions of the same array.",
  },
  {
    name: "getItemLabel",
    type: "(item: T, index: number) => string",
    description:
      "The name the component speaks: the status line reads it, and each peeking card's full-face button is named after it. Without it every card is called Item 1, Item 2 and so on, built from a template the file owns.",
  },
  {
    name: "emptyState",
    type: "ReactNode",
    description:
      "Replaces the whole deck when items is empty, printed inside a plain div of muted text. The default is the sentence No items to display., given as a prop default rather than written into the tree.",
  },
];

export const STACK_GEOMETRY_PROPS: PropDoc[] = [
  {
    name: "visibleCount",
    type: "number",
    default: "3",
    description:
      "How many layers are mounted, the front card included. The value is truncated, floored at one and capped at three, and with loop off it is further cut by how many items are left ahead of the active one, so the last card of a finite deck stands alone.",
  },
  {
    name: "stackOffset",
    type: "number",
    default: "12",
    description:
      "Pixels each peeking layer is pushed down by, added to the measured height of the active card to size the track, and multiplied by the layer's rank in its transform. A non-finite value falls back to twelve and a negative one is raised to zero.",
  },
  {
    name: "loop",
    type: "boolean",
    default: "true",
    description:
      "Whether the deck wraps. It decides which indices the layers are drawn from, whether the navigators disable themselves at either end, and whether the index is wrapped or clamped — and it is the reason a finite deck can show fewer layers than visibleCount asks for.",
  },
];

export const STACK_NAVIGATION_PROPS: PropDoc[] = [
  {
    name: "activeIndex",
    type: "number",
    description:
      "The controlled index. The component normalises whatever it is given — a non-finite value becomes zero, then the index is wrapped or clamped by loop — and navigation still calls onActiveIndexChange without ever touching its own state while this is set.",
  },
  {
    name: "defaultActiveIndex",
    type: "number",
    default: "0",
    description:
      "The uncontrolled starting index, read once into state. A value past the end is normalised rather than rejected, and after that the deck is on its own.",
  },
  {
    name: "onActiveIndexChange",
    type: "(index: number) => void",
    description:
      "Called for every route into a new card: keyboard, wheel, swipe, navigator and the peeking cards' own buttons. It is not called when the deck has fewer than two items, nor when the target normalises to the card already in front.",
  },
  {
    name: "wheel",
    type: "boolean",
    default: "true",
    description:
      "Attaches a non-passive wheel listener to the region. Vertical deltas accumulate until they pass twenty-four pixels, a gesture older than 160 milliseconds restarts the count, and after a card moves the accumulator is set to Infinity so the rest of the same spin is swallowed.",
  },
  {
    name: "swipe",
    type: "boolean",
    default: "true",
    description:
      "Vertical touch swipes: a single touch, at least 35 pixels of vertical travel, and more vertical than horizontal. The track also cancels the browser's own scrolling during such a gesture, which is why this prop exists separately from wheel.",
  },
  {
    name: "showNavigators",
    type: "boolean",
    default: "true",
    description:
      "The two arrow buttons in the footer, which are the only controls a pointer user gets. They are hidden at one item, hidden while expanded, and one of them disables itself at the ends of a deck that does not loop.",
  },
  {
    name: "showStatus",
    type: "boolean",
    default: "true",
    description:
      "The name and position under the deck. Turning it off does not remove the element: the span stays in the tree with the sr-only class, still a polite aria-live region with aria-atomic, so the announcement survives the loss of the words.",
  },
  {
    name: "ariaLabel",
    type: "string",
    default: '"Card stack"',
    description:
      "Names the region. The region is also given aria-roledescription of carousel and tabIndex of zero, and neither of those two is a prop — the deck is focusable because arrow keys are bound to it, and it is a carousel as far as a screen reader is concerned.",
  },
  {
    name: "previousLabel",
    type: "string",
    default: '"Previous item"',
    description:
      "The aria-label of the button drawn as an up arrow, which moves to the previous item. Renamable, unlike the word Show on the peeking cards or Item on the fallback names.",
  },
  {
    name: "nextLabel",
    type: "string",
    default: '"Next item"',
    description:
      "The aria-label of the button drawn as a down arrow, which moves to the next item. Both navigators are real buttons, so Enter and Space come from the browser.",
  },
];

export const STACK_EXPANSION_PROPS: PropDoc[] = [
  {
    name: "expandable",
    type: "boolean",
    default: "false",
    description:
      "Whether the deck may become a list at all. Everything else in this group is read through it: isExpanded is expandable and the caller's expanded, so an expanded prop without expandable does nothing.",
  },
  {
    name: "expanded",
    type: "boolean",
    description:
      "The controlled half. When it is undefined the component keeps its own expanded state, and the setter still calls onExpandedChange either way, which is what lets an app's own button drive the deck without owning it.",
  },
  {
    name: "defaultExpanded",
    type: "boolean",
    default: "false",
    description:
      "The uncontrolled starting state, read once into state. Only reachable when expandable is on; an expansion opened this way is not a hover-opened one, so leaving the deck with the pointer does not close it.",
  },
  {
    name: "onExpandedChange",
    type: "(expanded: boolean) => void",
    description:
      "Called whenever the deck opens or closes, whether the change came from the button, from hover, or from the component's own state.",
  },
  {
    name: "showExpandButton",
    type: "boolean",
    default: "false",
    description:
      "The toggle in the footer, carrying aria-expanded and the text of expandLabel or collapseLabel. It is independent of showNavigators, and hiding it while the deck is still expandable leaves the hover route as the only way in.",
  },
  {
    name: "expandOnHover",
    type: "boolean",
    default: "false",
    description:
      "Opens the deck while the pointer stays still over it. Pointer entry, pointer movement and any wheel event — including one an inner control consumes, caught on the way in — restart the timer, and a touch pointer never starts one.",
  },
  {
    name: "hoverExpandDelay",
    type: "number",
    default: "2000",
    description:
      "Milliseconds of stillness before a hover opens the deck. Non-finite values fall back to two thousand and negative ones are raised to zero, which opens the deck on the next frame.",
  },
  {
    name: "hoverCollapseDelay",
    type: "number",
    default: "500",
    description:
      "Milliseconds after the pointer leaves before a deck opened by hover closes itself. A deck opened by the button is never closed this way, and moving back in before the timer fires cancels it. Same fallback rules as the expand delay.",
  },
  {
    name: "expandLabel",
    type: "string",
    default: '"Expand stack"',
    description:
      "The footer button's text while the deck is closed. It is a plain button label rather than an aria-label, so it is the visible word an app translates.",
  },
  {
    name: "collapseLabel",
    type: "string",
    default: '"Collapse stack"',
    description:
      "The same button's text while the deck is open, chosen by isExpanded at render time.",
  },
];

export const STACK_SURFACE_PROPS: PropDoc[] = [
  {
    name: "variant",
    type: "PanelVariant",
    default: '"elevated"',
    description:
      "One of the six picked from PanelProps and given to every card, so the deck is one surface repeated rather than a card that happens to hold panels.",
  },
  {
    name: "tone",
    type: "SurfaceTone",
    default: '"none"',
    description:
      "The tint of every card. This is the one picked prop that is renamed on the way in — the component destructures tone as surfaceTone — and none of the six is documented in this page's props tables by accident: they are Panel's, listed here because StackCarousel is the thing that hands them over.",
  },
  {
    name: "corner",
    type: "PanelCorner",
    default: '"auto"',
    description:
      "Passed twice: once to Panel and once to the wrapper of every card through getSurfaceCornerClass, so the layer and its surface round the same way.",
  },
  {
    name: "padding",
    type: "PanelPadding",
    default: '"sm"',
    description:
      "The padding inside every card, and therefore part of what the height measurement of the active card measures.",
  },
  {
    name: "transparency",
    type: "SurfaceTransparency",
    description:
      "Undefined unless an app sets it, in which case Panel resolves it from the variant. It is the only picked prop with no default of its own, which is why the playground leaves it alone rather than printing none.",
  },
  {
    name: "raisedSurface",
    type: "boolean",
    default: "false",
    description:
      "Given to every card, so a raised deck raises all of its layers, not only the one in front.",
  },
];

export const STACK_TABLES: { title: string; props: PropDoc[] }[] = [
  { title: "The deck and its cards", props: STACK_DECK_PROPS },
  { title: "Layers and wrapping", props: STACK_GEOMETRY_PROPS },
  { title: "Getting to the next card", props: STACK_NAVIGATION_PROPS },
  { title: "Expansion", props: STACK_EXPANSION_PROPS },
  { title: "Surface, picked from Panel", props: STACK_SURFACE_PROPS },
];

/* ── what the one key handler answers ─────────────────────────────────────── */

export const STACK_KEYS: { keys: string[]; action: string }[] = [
  {
    keys: ["ArrowDown"],
    action:
      "Moves to the next card, and the deck answers it whether the pointer is on a keyboard or a mouse: the handler maps ArrowDown and ArrowRight to the same step, so a vertical deck keeps both pairs.",
  },
  {
    keys: ["ArrowRight"],
    action:
      "The same step as ArrowDown. Neither pair is swapped for the other by orientation, because this component has no orientation — the deck is always vertical and the horizontal arrows are simply the other way to say forward.",
  },
  {
    keys: ["ArrowUp"],
    action:
      "Moves to the previous card, paired with ArrowLeft in the same ternary. With loop off the index is clamped, so the first card answers the key by staying put.",
  },
  {
    keys: ["ArrowLeft"],
    action:
      "The same step as ArrowUp. All four arrows are prevented only when they actually move something, and only while the deck region itself holds focus.",
  },
  {
    keys: ["Home"],
    action:
      "Jumps to index zero. The clamp happens in the same expression that reads the key, and the target is still run through the loop or clamp that every other route goes through.",
  },
  {
    keys: ["End"],
    action:
      "Jumps to the last index, counted from items.length rather than from the number of layers, so a deck showing three cards still ends at the fifth card.",
  },
  {
    keys: ["Enter", "Space"],
    action:
      "Activate the navigators, the expand button and each peeking card's full-face button. All of them are real buttons, so this comes from the browser and there is no handler in this file to add a key to.",
  },
  {
    keys: ["Tab"],
    action:
      "Moves through the region and then into the card in front, because every other card is inert. The handler neither intercepts nor swallows it — a Tab that reaches the deck is simply not one of the keys the ternary names.",
  },
];

export const STACK_KEYLESS: { keys: string[]; action: string }[] = [
  {
    keys: ["—"],
    action:
      "There is no key for the wheel, no key for a swipe, and no key that opens the expanded list: the expand button is the only route to it from the keyboard, and it is hidden unless showExpandButton is on.",
  },
];

/* ── the tone control, shared with the rest of the docs ───────────────────── */

export const TONE_CONTROL = {
  render: ({ state, set }: PlaygroundControlContext) => (
    <SurfaceToneSwatches
      value={(state.tone as SurfaceTone | undefined) ?? "none"}
      onSelect={(tone) => set("tone", tone)}
    />
  ),
};
