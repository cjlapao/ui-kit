import { useEffect, useRef, type ReactElement } from "react";
import { OrganizationChart } from "@cjlapao/ui-kit";
import type { OrganizationChartProps, OrgChartRenderContext } from "@cjlapao/ui-kit";
import {
  Playground,
  usePlayground,
  type PlaygroundPreviewProps,
  type PlaygroundState,
} from "../../shared/playground";
import {
  CAPTION_ATTR,
  CHART_REPORT,
  KEYBOARD_REPORT,
  REPORT_ATTR,
  ROOT_ATTR,
  SELECT_REPORT,
  STAGE_CLASS,
  badgesIn,
  boxesIn,
  cardLabelOf,
  cardsIn,
  checkedOf,
  collapsibleOffOf,
  connectorsIn,
  countsOf,
  customContentOf,
  datasetNameOf,
  disabledOf,
  drawsNothing,
  emptyWordsOf,
  groupsIn,
  levelOf,
  nodesForState,
  seedExpandedIds,
  seedSelectedIds,
  selectionModeOf,
  selectedOf,
  startExpandedOf,
  startSelectedOf,
  tabIndexOf,
  togglesIn,
} from "./orgChartFixture";
import { orgChartCode, orgChartConfig, plainProps, shown } from "./orgChartPlayground";

const quote = (value: string): string => `“${value}”`;

const plural = (count: number, one: string, many?: string): string =>
  `${count} ${count === 1 ? one : (many ?? `${one}s`)}`;

/**
 * The card content the `customContent` knob hands to `renderNode`. It draws exactly the
 * markup the Code view prints in `CARD_CONTENT_SOURCE` — the snippet test holds the two
 * to the same class strings, so a reader copying the snippet gets what they were shown.
 */
const cardContent = ({
  node,
  level,
  selected,
}: OrgChartRenderContext): ReactElement => (
  <>
    <span className="text-[10px] font-semibold uppercase tracking-wide text-neutral-400">
      L{level}
    </span>
    <span className="max-w-44 truncate text-sm font-medium text-neutral-800 dark:text-neutral-100">
      {node.label}
    </span>
    {node.description ? (
      <span className="max-w-44 truncate text-xs text-neutral-500 dark:text-neutral-400">
        {node.description}
      </span>
    ) : null}
    {selected ? (
      <span className="text-[10px] font-semibold uppercase tracking-wide text-neutral-500">
        chosen
      </span>
    ) : null}
  </>
);

/** What the rendered chart says about itself, read out of the DOM it just produced. */
type Seen = {
  cards: HTMLElement[];
  groups: number;
  toggles: number;
  boxes: number;
  badges: number;
  connectors: number;
  open: string[];
  shut: string[];
  deepest: number;
  tabbable: string[];
  unreachable: string[];
  chosen: string[];
  mixed: string[];
  words: string;
};

const seenOf = (root: HTMLElement): Seen => {
  const cards = cardsIn(root);
  return {
    cards,
    groups: groupsIn(root).length,
    toggles: togglesIn(root).length,
    boxes: boxesIn(root).length,
    badges: badgesIn(root).length,
    connectors: connectorsIn(root).length,
    open: cards.filter((card) => card.getAttribute("aria-expanded") === "true").map(cardLabelOf),
    shut: cards.filter((card) => card.getAttribute("aria-expanded") === "false").map(cardLabelOf),
    deepest: cards.reduce((best, card) => Math.max(best, levelOf(card)), 0),
    tabbable: cards.filter((card) => tabIndexOf(card) === 0).map(cardLabelOf),
    unreachable: cards.filter((card) => disabledOf(card) === "true").map(cardLabelOf),
    chosen: cards
      .filter((card) => selectedOf(card) === "true" || checkedOf(card) === "true")
      .map(cardLabelOf),
    mixed: cards.filter((card) => checkedOf(card) === "mixed").map(cardLabelOf),
    words: emptyWordsOf(root),
  };
};

const list = (labels: string[]): string => labels.map(quote).join(", ");

/**
 * The preview. The chart keeps its own open list and its own selection — the page hands
 * over seeds and steps back — so the reader's clicks and keystrokes land inside the
 * component. The hidden spans beside it and the line above it are written back from the
 * DOM the component just produced, which is what the preview test reads and the only way
 * the caption can stay true to a card the page does not own.
 */
const Chart = ({ state }: PlaygroundPreviewProps) => {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<HTMLSpanElement | null>(null);
  const chosenRef = useRef<HTMLSpanElement | null>(null);
  const keysRef = useRef<HTMLSpanElement | null>(null);
  const captionRef = useRef<HTMLParagraphElement | null>(null);

  const dataset = datasetNameOf(state);
  const counts = countsOf(dataset);
  const mode = selectionModeOf(state);
  const collapsibleOff = collapsibleOffOf(state);

  /* The two seed lists and the custom card ride on `emit`, not on `plainProps`, so the
   * stage reads them the same way the Code view does — same gate, same ids, or the
   * snippet and the chart drift. */
  const expandedSeed =
    startExpandedOf(state) === "all" ? null : seedExpandedIds(dataset, startExpandedOf(state));
  const selectedSeed = shown("startSelected", state)
    ? seedSelectedIds(dataset, startSelectedOf(state))
    : [];

  const props: OrganizationChartProps = {
    nodes: nodesForState(state),
    ...plainProps(state),
    ...(expandedSeed === null ? {} : { defaultExpandedIds: expandedSeed }),
    ...(selectedSeed.length ? { defaultSelectedIds: selectedSeed } : {}),
    ...(shown("customContent", state) && customContentOf(state) ? { renderNode: cardContent } : {}),
  };

  const writeBack = (): void => {
    const root = rootRef.current;
    if (!root) return;
    const seen = seenOf(root);
    const nothing = drawsNothing(state);

    if (chartRef.current) {
      const parts: string[] = [];
      if (nothing) {
        parts.push(
          `no card is drawn and the box says ${quote(seen.words || "nothing at all")}`,
        );
      } else {
        parts.push(`${plural(seen.cards.length, "card")} drawn`);
        parts.push(`${seen.groups} ${seen.groups === 1 ? "group" : "groups"}`);
        parts.push(
          `${plural(seen.toggles, "toggle")}, ${seen.open.length} open, ${seen.shut.length} shut`,
        );
        if (seen.badges) parts.push(`${plural(seen.badges, "count badge")} on shut toggles`);
        parts.push(`deepest level ${seen.deepest}`);
        parts.push(`${plural(seen.connectors, "connector line")} drawn`);
        if (seen.boxes) parts.push(`${plural(seen.boxes, "box", "boxes")} published on the cards`);
        if (seen.unreachable.length)
          parts.push(
            `${list(seen.unreachable)} ${seen.unreachable.length === 1 ? "is" : "are"} unreachable`,
          );
      }
      chartRef.current.textContent = parts.join("; ");
    }

    if (chosenRef.current) {
      if (mode === "none") {
        chosenRef.current.textContent =
          "choosing is off, so no card carries aria-selected or aria-checked";
      } else if (seen.chosen.length === 0 && seen.mixed.length === 0) {
        chosenRef.current.textContent = `choosing is on (${mode}) and nothing is chosen yet`;
      } else {
        const parts: string[] = [];
        if (seen.chosen.length)
          parts.push(
            `${list(seen.chosen)} ${seen.chosen.length === 1 ? "reads" : "read"} as chosen`,
          );
        if (seen.mixed.length) parts.push(`${list(seen.mixed)} as partly chosen`);
        chosenRef.current.textContent = parts.join("; ");
      }
    }

    if (keysRef.current) {
      if (nothing) {
        keysRef.current.textContent = "there is no card for Tab to reach";
      } else {
        const skipped = seen.unreachable.length
          ? `; ${list(seen.unreachable)} ${seen.unreachable.length === 1 ? "is" : "are"} stepped over`
          : "";
        keysRef.current.textContent = `${plural(seen.cards.length, "card")} drawn, ${
          seen.tabbable.length === 1
            ? `one tab stop (${list(seen.tabbable)})`
            : `all ${seen.tabbable.length} of them tab stops`
        }${skipped} — Enter and Space are the only keys the component reads`;
      }
    }

    if (captionRef.current) {
      if (nothing) {
        captionRef.current.textContent = seen.words
          ? `Nothing was handed over, so the chart says what the page wrote for it — ${quote(
              seen.words,
            )} — inside the same role="tree" box, and nothing else.`
          : 'An empty chart with no emptyMessage is a role="tree" box holding nothing at all: no card, no line of text, no word from the kit.';
      } else if (collapsibleOff) {
        captionRef.current.textContent = `The toggles are gone, so ${plural(
          counts.branches,
          "branch",
        )} can be open or shut only by the list the page holds — the cards still publish aria-expanded, and a reader has no pointer way to change it.`;
      } else if (seen.unreachable.length) {
        captionRef.current.textContent = `${list(
          seen.unreachable,
        )} keeps its toggle, its border and its second line, and refuses the card click, the toggle click and Enter; Tab walks past it.`;
      } else if (mode === "checkbox") {
        captionRef.current.textContent = `A branch fills from its reports: clicking one card writes that card and every card below it, and ${plural(
          seen.badges,
          "shut toggle",
        )} still counts what it is hiding.`;
      } else if (counts.leaves > 3) {
        captionRef.current.textContent = `${plural(
          counts.rows,
          "card",
        )} drawn, the deepest at level ${seen.deepest}; the box itself scrolls sideways, because overflow-x-auto lives on the chart container, not on the page.`;
      } else {
        captionRef.current.textContent = `${plural(
          counts.rows,
          "card",
        )} drawn from ${counts.roots} ${counts.roots === 1 ? "root" : "roots"}: every enabled card is a tab stop of its own, and Enter or Space is the only key this component listens for.`;
      }
    }
  };

  /* The observer lives for the life of the stage, so it has to reach the *current*
   * write-back and not the one from the first render — a stale one pastes yesterday's
   * state over today's the moment a card changes. The spans these write into sit outside
   * the watched subtree, so a report never re-triggers the observer. */
  const write = useRef(writeBack);
  write.current = writeBack;

  useEffect(() => {
    writeBack();
  });
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const observer = new MutationObserver(() => write.current());
    observer.observe(root, {
      attributes: true,
      childList: true,
      subtree: true,
      characterData: true,
    });
    return () => observer.disconnect();
  }, []);

  return (
    <div className="flex flex-col gap-3" data-stage={STAGE_CLASS}>
      <p
        className="text-xs text-neutral-500 dark:text-neutral-400"
        ref={captionRef}
        {...{ [CAPTION_ATTR]: "" }}
      />
      <div
        ref={rootRef}
        className="max-w-full overflow-hidden rounded-lg border border-neutral-200 dark:border-neutral-800"
        {...{ [ROOT_ATTR]: "" }}
      >
        <OrganizationChart {...props} />
      </div>
      <span hidden ref={chartRef} {...{ [REPORT_ATTR]: CHART_REPORT }} />
      <span hidden ref={chosenRef} {...{ [REPORT_ATTR]: SELECT_REPORT }} />
      <span hidden ref={keysRef} {...{ [REPORT_ATTR]: KEYBOARD_REPORT }} />
      <p className="text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
        The open list and the chosen cards belong to the chart until the page takes them
        over; the round toggle is the only pointer way in, and the keyboard has Enter,
        Space and the Tab key — nothing else.
      </p>
    </div>
  );
};

/** What the controls column says about the state the reader is looking at. */
const hintFor = (state: PlaygroundState): string => {
  const counts = countsOf(datasetNameOf(state));
  if (counts.rows === 0)
    return "Nothing was handed over, and the component has no word of its own for that — the empty line is whatever the page writes, or no line at all.";
  if (counts.branches === 0)
    return "No card here has children, so there is no toggle anywhere, no elbow line and no aria-expanded on any of them.";
  if (state.disabledBranch === true)
    return "The unreachable card keeps its toggle and refuses it too, along with the card click and Enter — and Tab walks past it, because it is out of the tab order.";
  if (state.collapsible === false)
    return "With no toggles a branch can never be shut by hand: the open list is entirely the page's, and aria-expanded on the card is the only trace of it.";
  if (state.customContent === true)
    return "The page draws the icon, the label and the second line — the card, its roles, its corner checkbox and its toggle stay the component's, so a custom card cannot lose them.";
  if (selectionModeOf(state) === "none")
    return "Nothing is selectable here: a card click, Enter and Space all do nothing until choosing is turned on — the toggle is the only click that lands.";
  if (selectionModeOf(state) === "checkbox")
    return "Clicking a branch writes its own id and every descendant's in one go, and clears them the same way; a branch whose reports are all chosen reads true.";
  if (selectionModeOf(state) === "single")
    return "Clicking the same card twice keeps it chosen: single replaces the selection, it never clears it.";
  if (counts.leaves > 4)
    return "Every enabled card is its own tab stop, so Tab walks the whole chart — there is no roving tabindex and no arrow key here.";
  return "Tab reaches every card in turn, Enter or Space chooses, and the toggle beside it opens or shuts the branch underneath.";
};

/* A new org, a new set of seeds or a new disabled card is a new chart rather than a live
 * edit: which branches the reader shut belong to the data they were handed. */
const Stage = (props: PlaygroundPreviewProps) => (
  <Chart
    key={[
      props.state.dataset,
      props.state.showIcons,
      props.state.showDescriptions,
      props.state.disabledBranch,
      props.state.startExpanded,
      props.state.startSelected,
    ].join(":")}
    {...props}
  />
);

export function OrgChartPlayground() {
  const playground = usePlayground(orgChartConfig);
  return (
    <Playground
      playground={playground}
      code={orgChartCode}
      preview={Stage}
      filename="OrgChartDemo.tsx"
      hint={hintFor}
    />
  );
}

export default OrgChartPlayground;
