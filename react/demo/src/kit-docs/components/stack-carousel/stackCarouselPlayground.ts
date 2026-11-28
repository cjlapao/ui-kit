/**
 * The Stack Carousel playground's schema, and the demo the Code view prints.
 *
 * Thirty-four props: twenty-eight of the component's own and six picked out of
 * `PanelProps` and handed to every card. The four that decide what the reader is
 * looking at are not the four a docstring would pick: `items.length` (under two
 * and no route into the deck works), `expandable` gating every other expansion
 * prop, whether `expanded` is present at all, and which of the two indices the
 * deck is obeying — `activeIndex` or the one it keeps itself.
 *
 * Every `default` below is the component's own: `visibleCount` really is 3,
 * `stackOffset` really is 12, `hoverExpandDelay` really is 2000, `ariaLabel`
 * really is `"Card stack"`. Where the demo starts somewhere else than the
 * component does — the deck is expandable and controlled here, because the page
 * is demonstrating an app driving it — `docDefault` carries the documented
 * value so the printed snippet still says so. Levers the component never names
 * (`items`, `renderItem`, `holdsInput`, `getItemLabel`, `getItemKey`,
 * `emptyState`, `active`, `report`, `expanded`, `transparency`) carry
 * `prop: null` and are written out by hand below.
 */
import type {
  PlaygroundCodeContext,
  PlaygroundConfig,
  PlaygroundField,
  PlaygroundGroup,
  PlaygroundState,
} from "../../shared/playground";
import { panelCornerOptions, panelPaddingOptions, surfaceVariantOptions } from "../../shared/options";
import {
  CARD_REVIEW_OFF,
  DECK,
  EMPTY_STATE_CUSTOM,
  COLLAPSE_LABEL_DEFAULT,
  EXPAND_LABEL_DEFAULT,
  NEXT_LABEL_DEFAULT,
  PREV_LABEL_DEFAULT,
  REGION_LABEL_DEFAULT,
  TONE_CONTROL,
} from "./stackCarouselFixture";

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

export const DECK_LENGTH = DECK.length;

export const itemsOf = (state: PlaygroundState): number =>
  Math.max(0, Math.min(DECK_LENGTH, Math.floor(num(state, "items", DECK_LENGTH))));

/** The knob, not the prop: which index the app is putting in front, if any. */
export const activeOf = (state: PlaygroundState): number | null => {
  const value = state.active;
  if (value === undefined || value === "uncontrolled") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.max(0, Math.floor(parsed)) : null;
};

export const controlled = (state: PlaygroundState): boolean => activeOf(state) !== null;

export const defaultActiveOf = (state: PlaygroundState): number =>
  Math.max(0, Math.min(DECK_LENGTH - 1, Math.floor(num(state, "defaultActiveIndex", 0))));

/** The knob behind the `expanded` prop: controlled true, false, or absent. */
export const expandedKnobOf = (state: PlaygroundState): boolean | null => {
  const value = state.expanded;
  if (value === "expanded") return true;
  if (value === "collapsed") return false;
  return null;
};

/** `isExpanded`, exactly as the component computes it. */
export function expandedOf(state: PlaygroundState): boolean {
  const expandable = state.expandable !== false;
  const controlledExpansion = expandedKnobOf(state);
  return expandable && (controlledExpansion === null ? on(state, "defaultExpanded") : controlledExpansion);
}

/**
 * `layers` from the source: truncated, floored at one, capped at three, and cut
 * by how many items are left ahead of the active card when the deck does not
 * wrap. `index` is where the deck actually stands, which the stage knows and the
 * schema does not.
 */
export function layersOf(state: PlaygroundState, index: number): number {
  const count = itemsOf(state);
  if (count === 0) return 0;
  const asked = Math.max(1, Math.min(3, Math.trunc(num(state, "visibleCount", 3)) || 1));
  const ahead = on(state, "loop") ? count : count - index;
  return Math.min(ahead, asked);
}

export type StackFacts = {
  items: number;
  index: number;
  layers: number;
  offset: number;
  loop: boolean;
  expanded: boolean;
  navigable: boolean;
};

/** What the stage and the page both need: is there anywhere to go, and how deep. */
export function stackFacts(state: PlaygroundState): StackFacts {
  const items = itemsOf(state);
  const controlledIndex = activeOf(state);
  const index = Math.max(0, Math.min(Math.max(0, items - 1), controlledIndex ?? defaultActiveOf(state)));
  const loop = state.loop !== false;
  return {
    items,
    index,
    layers: layersOf(state, index),
    offset: Math.max(0, num(state, "stackOffset", 12)),
    loop,
    expanded: expandedOf(state),
    navigable: items > 1,
  };
}

const HAS_CARDS = (state: PlaygroundState) => itemsOf(state) > 0;
const UNCONTROLLED = (state: PlaygroundState) => activeOf(state) === null;
const EXPANSIBLE = (state: PlaygroundState) => state.expandable !== false;
const FREE_EXPANSION = (state: PlaygroundState) => EXPANSIBLE(state) && expandedKnobOf(state) === null;
const HOVERING = (state: PlaygroundState) => on(state, "expandOnHover");
const BUTTON_OPEN = (state: PlaygroundState) => EXPANSIBLE(state) && on(state, "showExpandButton");
const WITH_NAVS = (state: PlaygroundState) => state.showNavigators !== false && itemsOf(state) > 1;

const GROUPS: PlaygroundGroup[] = [
  { id: "deck", title: "The deck", defaultOpen: true },
  { id: "layers", title: "Layers", defaultOpen: true },
  { id: "navigation", title: "Getting to the next card", defaultOpen: true },
  { id: "expansion", title: "Expansion", defaultOpen: false },
  { id: "surface", title: "Surface", defaultOpen: false },
];

const NUMBER_OPTIONS = (values: number[]) =>
  values.map((value) => ({ label: String(value), value: String(value) }));

export const STACK_FIELDS: PlaygroundField[] = [
  /* ── the deck ────────────────────────────────────────────────────────────── */
  {
    kind: "number",
    id: "items",
    label: "Cards in the deck",
    group: "deck",
    default: DECK_LENGTH,
    min: 0,
    max: DECK_LENGTH,
    step: 1,
    prop: null,
  },
  {
    kind: "toggle",
    id: "renderItem",
    label: "Draw each card with renderItem",
    group: "deck",
    default: true,
    prop: null,
  },
  {
    kind: "toggle",
    id: "holdsInput",
    label: "Let the card hold a text field",
    group: "deck",
    default: false,
    prop: null,
    when: (state) => state.renderItem !== false,
  },
  {
    kind: "toggle",
    id: "getItemLabel",
    label: "Name the cards with getItemLabel",
    group: "deck",
    default: true,
    prop: null,
  },
  {
    kind: "toggle",
    id: "getItemKey",
    label: "Key the cards with getItemKey",
    group: "deck",
    default: true,
    prop: null,
  },
  {
    kind: "choice",
    id: "emptyState",
    label: "When the deck is empty",
    group: "deck",
    default: "default",
    options: [
      { label: "The component's own sentence", value: "default" },
      { label: "The app's own content", value: "custom" },
    ],
    control: "segments",
    prop: null,
    when: (state) => itemsOf(state) === 0,
  },

  /* ── layers ──────────────────────────────────────────────────────────────── */
  {
    kind: "choice",
    id: "visibleCount",
    label: "Layers mounted",
    group: "layers",
    default: "3",
    docDefault: "3",
    options: NUMBER_OPTIONS([1, 2, 3]),
    control: "segments",
    valueType: "number",
    when: HAS_CARDS,
  },
  {
    kind: "number",
    id: "stackOffset",
    label: "Peek per layer, in pixels",
    group: "layers",
    default: 12,
    docDefault: 12,
    min: 0,
    max: 24,
    step: 4,
    when: HAS_CARDS,
  },
  {
    kind: "toggle",
    id: "loop",
    label: "Wrap at either end",
    group: "layers",
    default: true,
    docDefault: true,
    when: HAS_CARDS,
  },

  /* ── navigation ──────────────────────────────────────────────────────────── */
  {
    kind: "choice",
    id: "active",
    label: "Who owns the front card",
    group: "navigation",
    default: "0",
    options: [
      { label: "The app decides", value: "uncontrolled" },
      ...NUMBER_OPTIONS([0, 1, 2, 3, 4]),
    ],
    control: "select",
    prop: null,
    when: HAS_CARDS,
  },
  {
    kind: "toggle",
    id: "report",
    label: "Keep a log of every move",
    group: "navigation",
    default: true,
    prop: null,
    when: HAS_CARDS,
  },
  {
    kind: "choice",
    id: "defaultActiveIndex",
    label: "Where it starts",
    group: "navigation",
    default: "0",
    docDefault: "0",
    options: NUMBER_OPTIONS([0, 1, 2]),
    control: "segments",
    valueType: "number",
    when: (state) => HAS_CARDS(state) && UNCONTROLLED(state),
  },
  {
    kind: "toggle",
    id: "wheel",
    label: "Answer the wheel",
    group: "navigation",
    default: true,
    docDefault: true,
    when: HAS_CARDS,
  },
  {
    kind: "toggle",
    id: "swipe",
    label: "Answer a touch swipe",
    group: "navigation",
    default: true,
    docDefault: true,
    when: HAS_CARDS,
  },
  {
    kind: "toggle",
    id: "showNavigators",
    label: "Show the two arrow buttons",
    group: "navigation",
    default: true,
    docDefault: true,
    when: HAS_CARDS,
  },
  {
    kind: "toggle",
    id: "showStatus",
    label: "Show the name and position",
    group: "navigation",
    default: true,
    docDefault: true,
    when: HAS_CARDS,
  },
  {
    kind: "text",
    id: "ariaLabel",
    label: "Name of the region",
    group: "navigation",
    default: REGION_LABEL_DEFAULT,
    docDefault: REGION_LABEL_DEFAULT,
    when: HAS_CARDS,
  },
  {
    kind: "text",
    id: "previousLabel",
    label: "Name of the first button",
    group: "navigation",
    default: PREV_LABEL_DEFAULT,
    docDefault: PREV_LABEL_DEFAULT,
    when: WITH_NAVS,
  },
  {
    kind: "text",
    id: "nextLabel",
    label: "Name of the second button",
    group: "navigation",
    default: NEXT_LABEL_DEFAULT,
    docDefault: NEXT_LABEL_DEFAULT,
    when: WITH_NAVS,
  },

  /* ── expansion ───────────────────────────────────────────────────────────── */
  {
    kind: "toggle",
    id: "expandable",
    label: "Let the deck become a list",
    group: "expansion",
    default: true,
    docDefault: false,
  },
  {
    kind: "choice",
    id: "expanded",
    label: "Who owns the expansion",
    group: "expansion",
    default: "collapsed",
    options: [
      { label: "The app decides", value: "uncontrolled" },
      { label: "Open as a list", value: "expanded" },
      { label: "Closed as a deck", value: "collapsed" },
    ],
    control: "select",
    prop: null,
    when: EXPANSIBLE,
  },
  {
    kind: "toggle",
    id: "defaultExpanded",
    label: "Start it open",
    group: "expansion",
    default: false,
    docDefault: false,
    when: FREE_EXPANSION,
  },
  {
    kind: "toggle",
    id: "showExpandButton",
    label: "Put the toggle in the footer",
    group: "expansion",
    default: true,
    docDefault: false,
    when: EXPANSIBLE,
  },
  {
    kind: "toggle",
    id: "expandOnHover",
    label: "Open it on a still pointer",
    group: "expansion",
    default: false,
    docDefault: false,
    when: EXPANSIBLE,
  },
  {
    kind: "choice",
    id: "hoverExpandDelay",
    label: "How still before it opens",
    group: "expansion",
    default: "2000",
    docDefault: "2000",
    options: [
      { label: "One second", value: "1000" },
      { label: "Two seconds", value: "2000" },
      { label: "Three seconds", value: "3000" },
    ],
    control: "select",
    valueType: "number",
    when: (state) => EXPANSIBLE(state) && HOVERING(state),
  },
  {
    kind: "number",
    id: "hoverCollapseDelay",
    label: "How late it closes after leaving",
    group: "expansion",
    default: 500,
    docDefault: 500,
    min: 0,
    max: 1000,
    step: 250,
    when: (state) => EXPANSIBLE(state) && HOVERING(state),
  },
  {
    kind: "text",
    id: "expandLabel",
    label: "Words on the toggle, closed",
    group: "expansion",
    default: EXPAND_LABEL_DEFAULT,
    docDefault: EXPAND_LABEL_DEFAULT,
    when: BUTTON_OPEN,
  },
  {
    kind: "text",
    id: "collapseLabel",
    label: "Words on the toggle, open",
    group: "expansion",
    default: COLLAPSE_LABEL_DEFAULT,
    docDefault: COLLAPSE_LABEL_DEFAULT,
    when: BUTTON_OPEN,
  },

  /* ── surface ─────────────────────────────────────────────────────────────── */
  {
    kind: "choice",
    id: "variant",
    label: "Panel variant",
    group: "surface",
    default: "elevated",
    docDefault: "elevated",
    options: surfaceVariantOptions.map((option) => ({ label: option.label, value: option.value })),
    control: "select",
  },
  {
    kind: "custom",
    id: "tone",
    label: "Tint of every card",
    group: "surface",
    default: "none",
    docDefault: "none",
    render: TONE_CONTROL.render,
  },
  {
    kind: "choice",
    id: "corner",
    label: "Corner of every card",
    group: "surface",
    default: "auto",
    docDefault: "auto",
    options: panelCornerOptions.map((option) => ({ label: option.label, value: option.value })),
    control: "select",
  },
  {
    kind: "choice",
    id: "padding",
    label: "Padding inside every card",
    group: "surface",
    default: "sm",
    docDefault: "sm",
    options: panelPaddingOptions.map((option) => ({ label: option.label, value: option.value })),
    control: "select",
  },
  {
    kind: "choice",
    id: "transparency",
    label: "Transparency",
    group: "surface",
    default: "omit",
    options: [
      { label: "Leave it to the variant", value: "omit" },
      { label: "None", value: "none" },
      { label: "Low", value: "low" },
      { label: "Medium", value: "medium" },
      { label: "High", value: "high" },
    ],
    control: "select",
    prop: null,
  },
  {
    kind: "toggle",
    id: "raisedSurface",
    label: "Raise every card",
    group: "surface",
    default: false,
    docDefault: false,
  },
];

export const STACK_CONFIG: PlaygroundConfig = { groups: GROUPS, fields: STACK_FIELDS };

/* ── the printed demo ─────────────────────────────────────────────────────── */

const REACT_IMPORT = `import { useState } from "react";`;

const CARD_BODY = [
  "<div className=\"flex items-start gap-3\">",
  "  <CustomIcon icon={task.icon} tone=\"blue\" size=\"sm\" />",
  "  <div className=\"min-w-0 flex-1 space-y-3\">",
  "    <h3 className=\"text-sm font-semibold\">{task.title}</h3>",
  "    <p className=\"text-sm leading-6 opacity-80\">{task.description}</p>",
  "    <Button size=\"xs\" variant=\"outline\">" + CARD_REVIEW_OFF + "</Button>",
  "  </div>",
  "</div>",
].join("\n");

const CARD_BODY_WITH_INPUT = [
  "<div className=\"flex items-start gap-3\">",
  "  <CustomIcon icon={task.icon} tone=\"blue\" size=\"sm\" />",
  "  <div className=\"min-w-0 flex-1 space-y-3\">",
  "    <h3 className=\"text-sm font-semibold\">{task.title}</h3>",
  "    <p className=\"text-sm leading-6 opacity-80\">{task.description}</p>",
  "    <input type=\"text\" aria-label=\"Comment on this card\" />",
  "    <Button size=\"xs\" variant=\"outline\">" + CARD_REVIEW_OFF + "</Button>",
  "  </div>",
  "</div>",
].join("\n");

function deckDeclaration(count: number, drawing: boolean): string {
  if (!drawing) {
    const titles = DECK.slice(0, count).map((task) => `  ${JSON.stringify(task.title)},`);
    if (titles.length === 0) return "const TITLES = [];";
    return ["const TITLES = [", ...titles, "];"].join("\n");
  }
  const rows = DECK.slice(0, count).map(
    (task) =>
      `  { id: ${JSON.stringify(task.id)}, title: ${JSON.stringify(task.title)}, description: ${JSON.stringify(
        task.description,
      )} },`,
  );
  if (rows.length === 0) return "const TASKS = [];";
  return ["const TASKS = [", ...rows, "];"].join("\n");
}

export function stackCode({ state, h }: PlaygroundCodeContext): string {
  const facts = stackFacts(state);
  const drawing = state.renderItem !== false;
  const controlledIndex = activeOf(state);
  // `expanded` is hidden whenever the deck cannot expand, and a prop the component
  // throws away should never reach a reader's clipboard.
  const controlledExpansion = EXPANSIBLE(state) ? expandedKnobOf(state) : null;
  const transparency = str(state, "transparency", "omit");

  const attributes: string[] = [];
  attributes.push(`items={${drawing ? "TASKS" : "TITLES"}}`);
  if (drawing) {
    attributes.push(
      `renderItem={(task) => (\n${h.indent(on(state, "holdsInput") ? CARD_BODY_WITH_INPUT : CARD_BODY, 6)}\n      )}`,
    );
  }
  if (on(state, "getItemKey")) {
    attributes.push(drawing ? "getItemKey={(task) => task.id}" : "getItemKey={(title) => title}");
  }
  if (on(state, "getItemLabel")) {
    attributes.push(
      drawing ? "getItemLabel={(task) => task.title}" : "getItemLabel={(title) => title}",
    );
  }
  if (facts.items === 0 && str(state, "emptyState", "default") === "custom") {
    attributes.push(`emptyState={<p className="text-sm">${EMPTY_STATE_CUSTOM}</p>}`);
  }

  attributes.push(...h.props());

  if (transparency !== "omit") {
    attributes.push(`transparency=${JSON.stringify(transparency)}`);
  }
  if (controlledIndex !== null) {
    attributes.push("activeIndex={active}");
    attributes.push("onActiveIndexChange={(next) => setActive(next)}");
  } else if (on(state, "report")) {
    attributes.push("onActiveIndexChange={(next) => setSeen(next)}");
  }
  if (controlledExpansion !== null) {
    attributes.push("expanded={open}");
    attributes.push("onExpandedChange={(next) => setOpen(next)}");
  }

  const deck = h.element("StackCarousel", attributes, 1, undefined);

  const lines = ["export default function SprintDeck() {"];
  const needsIndex = controlledIndex !== null || on(state, "report");
  if (controlledIndex !== null) lines.push("  const [active, setActive] = useState(0);");
  if (controlledIndex === null && on(state, "report")) lines.push("  const [seen, setSeen] = useState(0);");
  if (controlledExpansion !== null) lines.push("  const [open, setOpen] = useState(false);");
  if (needsIndex || controlledExpansion !== null) lines.push("");
  lines.push("  return (");
  lines.push(
    "    // Every card but the one in front is mounted for height and then made inert,",
  );
  lines.push(
    "    // so the only thing a reader can reach is the front card and the deck itself.",
  );
  lines.push(h.indent(deck, 6));
  lines.push("  );");
  lines.push("}");

  const decls = needsIndex || controlledExpansion !== null
    ? [deckDeclaration(facts.items, drawing), REACT_IMPORT, lines.join("\n")]
    : [deckDeclaration(facts.items, drawing), lines.join("\n")];

  return h.snippet({ imports: ["StackCarousel"], decls, body: "" });
}

/** The line under the code view, in the component's own terms. */
export function hintFor(state: PlaygroundState): string {
  const facts = stackFacts(state);
  if (facts.items === 0)
    return "No items, so none of this exists: navigate returns early below two items, and the track, the status line and the navigators are all replaced by the emptyState content.";
  if (facts.items === 1)
    return "One card is not a deck: navigate bails out before it normalises, so the keys, the wheel, the swipes and both navigators do nothing — and the navigators are not even rendered.";
  if (facts.expanded)
    return "Expanded, the deck is a list: every card is in the flow and none is inert, and the key handler, the wheel listener and the swipe handler all return before they read a thing.";
  if (state.showNavigators === false && state.showStatus === false)
    return "No buttons and no visible status: the deck is still a polite live region for a screen reader, but a pointer user has nothing to click and the only route to another card is the wheel, a swipe, or the peeking cards' own buttons.";
  if (state.showNavigators === false)
    return "The two arrow buttons were the entire pointer route: with them gone the deck moves on the wheel, a swipe, the arrow keys, or a click on a peeking card's full-face button.";
  if (facts.layers < 3 && facts.items > 1 && !facts.loop)
    return `Only ${facts.layers} of the ${Math.min(facts.items, 3)} layers asked for are mounted: with loop off, the deck cannot peek past the end of the array, so it shows what is left ahead of the front card.`;
  if (!facts.loop && facts.index === 0)
    return "A finite deck disables its previous button at the first card and clamps the index rather than wrapping it, so ArrowUp here is answered by staying put.";
  if (on(state, "expandOnHover"))
    return "A still pointer opens this deck, and any wheel event restarts that timer — even one an inner control consumes, because the component catches it on the way in.";
  if (state.showStatus === false)
    return "The status line is still in the document with the sr-only class, still aria-live polite and aria-atomic, which is what the prop's own comment promises when it says announcements remain.";
  return "Only the front card is un-inert: the layers behind it are mounted, measured and made invisible so the deck keeps one height, and each carries a full-face button that is the only way to pull it forward.";
}
