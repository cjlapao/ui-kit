import { useEffect, useRef } from "react";
import { CustomIcon, TimelinePanel } from "@cjlapao/ui-kit";
import type { IconName, TimelinePanelItem, TimelinePanelProps } from "@cjlapao/ui-kit";
import {
  Playground,
  usePlayground,
  type PlaygroundPreviewProps,
  type PlaygroundState,
} from "../../shared/playground";
import {
  CAPTION_ATTR,
  RAIL_REPORT,
  REPORT_ATTR,
  ROOT_ATTR,
  ROWS_REPORT,
  STATE_REPORT,
  STAGE_CLASS,
  buttonsIn,
  circlesIn,
  countsOf,
  datasetNameOf,
  drawsNothing,
  emptyOf,
  headerChipOf,
  headerOf,
  isDashed,
  linesIn,
  overflowIn,
  pathsIn,
  railOf,
  rowDelay,
  rowHasChip,
  rowIndent,
  rowsIn,
  shapeOf,
  skeletonRowsIn,
  specsOf,
  subtitlesIn,
  titlesIn,
  iconSlotsIn,
} from "./timelinePanelFixture";
import {
  plainProps,
  shown,
  timelinePanelCode,
  timelinePanelConfig,
} from "./timelinePanelPlayground";

const quote = (value: string): string => `“${value}”`;

const plural = (count: number, one: string, many?: string): string =>
  `${count} ${count === 1 ? one : (many ?? `${one}s`)}`;

/** The button the `headerButton` knob hands over — the same literal the Code view prints. */
const HEADER_ACTION = {
  label: "New snapshot",
  variant: "solid",
  color: "blue",
  size: "sm",
} as const;

/** The plain-data row becomes the item the component asks for, icon and all. */
const itemOf = (spec: ReturnType<typeof specsOf>[number]): TimelinePanelItem => ({
  id: spec.id,
  title: spec.title,
  ...(spec.subtitle ? { subtitle: spec.subtitle } : {}),
  ...(spec.icon
    ? {
        icon: <CustomIcon icon={spec.icon as IconName} customSize={16} />,
        ...(spec.iconBackground ? { iconBackground: true } : {}),
      }
    : {}),
  ...(spec.isRoot ? { isRoot: true } : {}),
  ...(spec.isCurrent ? { isCurrent: true } : {}),
  ...(spec.depth ? { depth: spec.depth } : {}),
  ...(spec.actions
    ? {
        actions: spec.actions.map((action) => ({
          label: action.label,
          variant: action.variant,
          color: action.tone,
          ...(action.disabled ? { disabled: true } : {}),
        })),
      }
    : {}),
  ...(spec.overflow
    ? {
        overflowActions: spec.overflow.map((action) => ({
          label: action.label,
          value: action.value,
          ...(action.danger ? { danger: true } : {}),
          ...(action.disabled ? { disabled: true } : {}),
        })),
      }
    : {}),
});

/** What the rendered panel says about itself, read out of the DOM it just produced. */
type Seen = {
  rows: HTMLElement[];
  titles: number;
  subtitles: number;
  icons: number;
  chips: number;
  indented: number;
  deepestIndent: number;
  delays: number;
  buttons: number;
  menus: number;
  rail: boolean;
  drawing: boolean;
  trunk: number;
  dashed: number;
  anchors: number;
  elbows: number;
  dots: number;
  skeletonRows: number;
  headerChip: boolean;
  heading: string;
  words: string;
};

const seenOf = (root: HTMLElement): Seen => {
  const rows = rowsIn(root);
  const rail = railOf(root);
  const circles = rail ? circlesIn(rail) : [];
  const lines = rail ? linesIn(rail) : [];
  return {
    rows,
    titles: titlesIn(root).length,
    subtitles: subtitlesIn(root).length,
    icons: iconSlotsIn(root).length,
    chips: rows.filter(rowHasChip).length,
    indented: rows.filter((row) => rowIndent(row) > 28).length,
    deepestIndent: rows.reduce((deepest, row) => Math.max(deepest, rowIndent(row)), 0),
    delays: rows.filter((row) => rowDelay(row) > 0).length,
    buttons: buttonsIn(root).length,
    menus: overflowIn(root).length,
    rail: rail !== null,
    drawing: rail !== null && (rail.getAttribute("class") ?? "").includes("timeline-rail-draw"),
    trunk: lines.length,
    dashed: lines.filter(isDashed).length,
    anchors: circles.filter((circle) => Number.parseFloat(circle.getAttribute("r") ?? "0") >= 6).length,
    elbows: pathsIn(rail ?? root).length,
    dots: circles.filter((circle) => Number.parseFloat(circle.getAttribute("r") ?? "0") === 3).length,
    skeletonRows: skeletonRowsIn(root).length,
    headerChip: headerChipOf(root) !== null,
    heading: (headerOf(root)?.textContent ?? "").trim(),
    words: (emptyOf(root)?.textContent ?? "").trim(),
  };
};

/**
 * The preview. Every row, every anchor and every line here is the component's own — the
 * page hands over data and props and nothing else. The hidden spans beside the card and
 * the line above it are written back from the DOM the component just produced, which is
 * what the preview test reads and the only way the caption can stay true to a rail the
 * page does not draw.
 */
const Card = ({ state }: PlaygroundPreviewProps) => {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const rowsRef = useRef<HTMLSpanElement | null>(null);
  const railRef = useRef<HTMLSpanElement | null>(null);
  const stateRef = useRef<HTMLSpanElement | null>(null);
  const captionRef = useRef<HTMLParagraphElement | null>(null);

  const dataset = datasetNameOf(state);
  const shape = shapeOf(state);
  const counts = countsOf(dataset, shape);
  const loading = state.loading === true;
  const skeleton = loading && String(state.loaderType ?? "spinner") === "skeleton";
  const nothing = drawsNothing(state);

  const props: TimelinePanelProps = {
    items: specsOf(dataset, shape).map(itemOf),
    ...plainProps(state),
    ...(shown("headerButton", state) && state.headerButton === true
      ? { headerAction: { ...HEADER_ACTION } }
      : {}),
  };

  const writeBack = (): void => {
    const root = rootRef.current;
    if (!root) return;
    const seen = seenOf(root);

    if (rowsRef.current) {
      if (nothing && !skeleton) {
        rowsRef.current.textContent = `no row is drawn and the card says ${quote(
          seen.words || "nothing at all",
        )}`;
      } else if (skeleton) {
        rowsRef.current.textContent = `${plural(
          seen.skeletonRows,
          "placeholder row",
        )} in the rows' own geometry, ${seen.headerChip ? "with a chip where the header button was" : "and no header button at all"}`;
      } else {
        const parts = [
          `${plural(seen.rows.length, "row")} drawn`,
          `${seen.icons} ${seen.icons === 1 ? "icon" : "icons"}, ${seen.chips} in a chip`,
          `${plural(seen.subtitles, "second line")}`,
          `${plural(seen.indented, "indented row")} — the deepest at ${seen.deepestIndent}px`,
          `${plural(seen.buttons, "button")} and ${plural(seen.menus, "⋮ menu")} on the right`,
        ];
        if (seen.delays) parts.push(`${plural(seen.delays, "row")} staggered`);
        if (loading) parts.push("the rows are live to nobody — pointer-events are off");
        rowsRef.current.textContent = parts.join("; ");
      }
    }

    if (railRef.current) {
      if (!seen.rail) {
        railRef.current.textContent = nothing
          ? "no rail at all: with no rows there is no height to draw one at"
          : "no rail: the component measures the rows before it draws one, and it has drawn nothing yet";
      } else {
        railRef.current.textContent = [
          `${plural(seen.trunk, "trunk segment")}, ${seen.dashed} dashed`,
          `${plural(seen.anchors, "anchor")} on the trunk`,
          `${plural(seen.elbows, "branch elbow")}`,
          `${plural(seen.dots, "trunk dot")}`,
          seen.drawing ? "drawing itself in" : "drawn once, with no animation",
        ].join("; ");
      }
    }

    if (stateRef.current) {
      if (skeleton) {
        stateRef.current.textContent = `loading, shown as placeholders — aria-busy is on the card${
          seen.headerChip ? " and the header button has stepped out for a chip" : ""
        }`;
      } else if (loading && !nothing) {
        stateRef.current.textContent =
          "loading over rows that are still drawn: a glass overlay on top, pointer events off underneath, and the header button withheld while it is up";
      } else if (loading) {
        stateRef.current.textContent =
          "loading with nothing loaded: a loader sits alone in the body where the rows would be, the empty message is not drawn at all, and the header keeps only its title";
      } else if (nothing) {
        stateRef.current.textContent = seen.words
          ? `not loading, no rows — the card shows ${quote(seen.words)}`
          : "not loading, no rows, and nothing to read";
      } else {
        stateRef.current.textContent = `not loading; ${plural(
          seen.buttons + seen.menus,
          "button",
        )} in the card are tab stops and the rows themselves are not`;
      }
    }

    if (captionRef.current) {
      if (skeleton) {
        captionRef.current.textContent = `The rows are not there yet, so the skeleton borrows their geometry — the same ${plural(
          counts.rows || Number(state.skeletonRows ?? 4),
          "row",
        )}, the same rail gap, the same icon circle — and the header button steps out for a chip so the header keeps its height.`;
      } else if (loading && !nothing) {
        captionRef.current.textContent =
          "The rows stay where they are under a glass overlay, and the whole body stops answering the pointer. The header sits outside the body, so the overlay never reached it — but the button in it is withheld for as long as the card is loading.";
      } else if (loading) {
        captionRef.current.textContent =
          "Nothing was handed over and the card is loading, so there is no empty message to read: a loader sits alone in the body, and the header keeps its title without its button.";
      } else if (nothing) {
        captionRef.current.textContent = seen.words
          ? `Nothing was handed over, so the card says ${quote(
              seen.words,
            )} — the kit's own line when the page writes none, and the page's own when it does.`
          : "Nothing was handed over and the page wrote no line for it, so the body holds the kit's English: “Nothing to show yet.”";
      } else if (counts.deepest > 3 && shape.nesting) {
        captionRef.current.textContent = `Depth is counted in 44px columns and capped at three, so the fourth and fifth rows sit in the same column: the deepest indent on the card is ${seen.deepestIndent}px, of which 28 is the rail.`;
      } else if (counts.currents > 0) {
        captionRef.current.textContent = `${plural(
          counts.rows,
          "row",
        )} on a trunk that turns dashed past the current anchor; ${plural(
          counts.indented,
          "row",
        )} hang off it with an elbow, and the row under the current anchor is drawn like any other row.`;
      } else {
        captionRef.current.textContent = `${plural(
          counts.rows,
          "row",
        )} with no current anchor, so nothing on the rail is dashed and every segment is solid. The rows are plain divs: the only keys a reader can use here belong to the buttons.`;
      }
    }
  };

  /* The observer lives for the life of the stage, so it has to reach the *current*
   * write-back and not the one from the first render — a stale one pastes yesterday's
   * rows over today's the moment the data changes. The spans these write into sit
   * outside the watched subtree, so a report never re-triggers the observer. */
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
        className="w-full rounded-lg bg-gradient-to-br from-indigo-100 via-neutral-50 to-rose-100 p-4 dark:from-slate-900 dark:via-neutral-950 dark:to-indigo-950"
        {...{ [ROOT_ATTR]: "" }}
      >
        <TimelinePanel {...props} />
      </div>
      <span hidden ref={rowsRef} {...{ [REPORT_ATTR]: ROWS_REPORT }} />
      <span hidden ref={railRef} {...{ [REPORT_ATTR]: RAIL_REPORT }} />
      <span hidden ref={stateRef} {...{ [REPORT_ATTR]: STATE_REPORT }} />
      <p className="text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
        The card is a Panel, the rail is measured from the rows it draws, and the only
        things a keyboard can reach are the buttons — the rows themselves are plain divs.
      </p>
    </div>
  );
};

/** What the controls column says about the state the reader is looking at. */
const hintFor = (state: PlaygroundState): string => {
  const dataset = datasetNameOf(state);
  const shape = shapeOf(state);
  const counts = countsOf(dataset, shape);
  if (counts.rows === 0)
    return "With no rows the body is the empty message — the kit's own English if the page writes none, and no live region around it, so a screen reader hears nothing when it changes.";
  if (state.loading === true && String(state.loaderType ?? "spinner") === "skeleton")
    return "The skeleton is not a generic card: it draws the same rows, the same rail gap and the same icon circle, so nothing jumps when the real rows arrive.";
  if (state.loading === true)
    return "Rows already loaded get a glass overlay rather than a swap; the body underneath turns pointer-events: none, but the header sits outside it and stays live.";
  if (counts.deepest > 3 && shape.nesting)
    return "Depth is asked for in the data and paid for in 44px columns — but the component caps it at three, so a fourth and a fifth row share a column.";
  if (!shape.icons)
    return "A row without an icon still has its elbow connector drawn to where the icon would have been, because the rail aims at the middle of that 32px slot.";
  if (!shape.currentAnchor)
    return "With no current anchor nothing is dashed: the trunk is solid the whole way down and the pulse is gone with it.";
  if (String(state.variant ?? "simple") === "simple" && String(state.tone ?? "none") === "none")
    return "Neutral by default: the rail, the chips and the heading all follow one hue, and with no hue they follow the neutral tokens the tree rail uses.";
  if (counts.withOverflow === 0)
    return "The ⋮ button is only built for a row that has menu items, so an empty array leaves no button behind to click.";
  return "Everything on the rail — trunk, anchors, elbows, dots — is measured from the rows, so changing the rows changes the drawing.";
};

/* A new set of rows is a new card rather than a live edit: the rail is measured once per
 * mount and the menu's open state belongs to the rows it was opened from. */
const Stage = (props: PlaygroundPreviewProps) => (
  <Card
    key={[
      props.state.dataset,
      props.state.icons,
      props.state.chips,
      props.state.subtitles,
      props.state.nesting,
      props.state.rootAnchor,
      props.state.currentAnchor,
      props.state.actions,
      props.state.overflow,
    ].join(":")}
    {...props}
  />
);

export function TimelinePanelPlayground() {
  const playground = usePlayground(timelinePanelConfig);
  return (
    <Playground
      playground={playground}
      code={timelinePanelCode}
      preview={Stage}
      filename="TimelinePanelDemo.tsx"
      hint={hintFor}
    />
  );
}

export default TimelinePanelPlayground;
