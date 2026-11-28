import { useEffect, useRef } from "react";
import { Tree } from "@cjlapao/ui-kit";
import type { TreeProps } from "@cjlapao/ui-kit";
import {
  Playground,
  usePlayground,
  type PlaygroundPreviewProps,
  type PlaygroundState,
} from "../../shared/playground";
import {
  CAPTION_ATTR,
  KEYBOARD_REPORT,
  REPORT_ATTR,
  ROOT_ATTR,
  SELECT_REPORT,
  STAGE_CLASS,
  TREE_REPORT,
  checkedOf,
  countsOf,
  datasetNameOf,
  drawsNothing,
  disabledOf,
  emptyWordsOf,
  filterOf,
  groupsIn,
  idsOfKind,
  itemsForState,
  keptIdsOf,
  chevronsIn,
  boxesIn,
  levelOf,
  rowLabelOf,
  rowsIn,
  seedExpandedIds,
  seedSelectedIds,
  selectedOf,
  selectionModeOf,
  startExpandedOf,
  startSelectedOf,
  tabIndexOf,
} from "./treeFixture";
import { plainProps, shown, treeCode, treeConfig } from "./treePlayground";

const quote = (value: string): string => `“${value}”`;

const plural = (count: number, one: string, many?: string): string =>
  `${count} ${count === 1 ? one : (many ?? `${one}s`)}`;

/** What the rendered tree says about itself, read out of the DOM it just produced. */
type Seen = {
  rows: HTMLElement[];
  groups: number;
  chevrons: number;
  boxes: number;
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
  const rows = rowsIn(root);
  return {
    rows,
    groups: groupsIn(root).length,
    chevrons: chevronsIn(root).length,
    boxes: boxesIn(root).length,
    open: rows.filter((row) => row.getAttribute("aria-expanded") === "true").map(rowLabelOf),
    shut: rows.filter((row) => row.getAttribute("aria-expanded") === "false").map(rowLabelOf),
    deepest: rows.reduce((best, row) => Math.max(best, levelOf(row)), 0),
    tabbable: rows.filter((row) => tabIndexOf(row) === 0).map(rowLabelOf),
    unreachable: rows.filter((row) => disabledOf(row) === "true").map(rowLabelOf),
    chosen: rows
      .filter((row) => selectedOf(row) === "true" || checkedOf(row) === "true")
      .map(rowLabelOf),
    mixed: rows.filter((row) => checkedOf(row) === "mixed").map(rowLabelOf),
    words: emptyWordsOf(root),
  };
};

const list = (labels: string[]): string => labels.map(quote).join(", ");

/**
 * The preview. The tree keeps its own open/shut and chosen lists — the page hands over
 * seeds and steps back — so the reader's clicks and keystrokes land inside the component.
 * The hidden spans beside it and the line above it are written back from the DOM the
 * component just produced, which is what the preview test reads and the only way the
 * caption can stay true to a branch the page does not own.
 */
const Outline = ({ state }: PlaygroundPreviewProps) => {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const treeRef = useRef<HTMLSpanElement | null>(null);
  const chosenRef = useRef<HTMLSpanElement | null>(null);
  const keysRef = useRef<HTMLSpanElement | null>(null);
  const captionRef = useRef<HTMLParagraphElement | null>(null);

  const dataset = datasetNameOf(state);
  const counts = countsOf(dataset);
  const mode = selectionModeOf(state);
  const filter = filterOf(state);

  /* The two seed lists ride on `emit`, not on `plainProps`, so the stage reads them the
   * same way the Code view does — same gate, same ids, or the snippet and the tree drift. */
  const expandedSeed = shown("startExpanded", state)
    ? seedExpandedIds(dataset, startExpandedOf(state))
    : [];
  const selectedSeed = shown("startSelected", state)
    ? seedSelectedIds(dataset, startSelectedOf(state))
    : [];

  const props: TreeProps = {
    items: itemsForState(state),
    ...plainProps(state),
    ...(expandedSeed.length ? { defaultExpandedIds: expandedSeed } : {}),
    ...(selectedSeed.length ? { defaultSelectedIds: selectedSeed } : {}),
  };

  const writeBack = (): void => {
    const root = rootRef.current;
    if (!root) return;
    const seen = seenOf(root);
    const nothing = drawsNothing(state);

    /* A branch the filter kept only because its own label matched has no kept child, so the
     * component renders it as a plain row: no chevron, no aria-expanded, nothing to open. */
    const kept = filter.trim().length ? keptIdsOf(dataset, filter) : null;
    const keptBranches = kept
      ? idsOfKind(dataset, "branches").filter((id) => kept.has(id)).length
      : 0;
    const drawnAsLeaf = Math.max(keptBranches - seen.open.length, 0);

    if (treeRef.current) {
      const parts: string[] = [];
      if (nothing) {
        parts.push(
          `no row is drawn and the region says ${quote(seen.words || "nothing at all")}`,
        );
      } else {
        parts.push(`${plural(seen.rows.length, "row")} drawn`);
        parts.push(`${seen.groups} ${seen.groups === 1 ? "group" : "groups"}`);
        parts.push(`${plural(seen.chevrons, "chevron")}, ${seen.open.length} open, ${seen.shut.length} shut`);
        parts.push(`deepest level ${seen.deepest}`);
        if (seen.boxes) parts.push(`${plural(seen.boxes, "box", "boxes")} published on the rows`);
        if (seen.unreachable.length)
          parts.push(`${list(seen.unreachable)} ${seen.unreachable.length === 1 ? "is" : "are"} unreachable`);
      }
      treeRef.current.textContent = parts.join("; ");
    }

    if (chosenRef.current) {
      if (mode === "none") {
        chosenRef.current.textContent =
          "choosing is off, so no row carries aria-selected or aria-checked";
      } else if (seen.chosen.length === 0 && seen.mixed.length === 0) {
        chosenRef.current.textContent = `choosing is on (${mode}) and nothing is chosen yet`;
      } else {
        const parts: string[] = [];
        if (seen.chosen.length) parts.push(`${list(seen.chosen)} ${seen.chosen.length === 1 ? "reads" : "read"} as chosen`);
        if (seen.mixed.length) parts.push(`${list(seen.mixed)} as partly chosen`);
        chosenRef.current.textContent = parts.join("; ");
      }
    }

    if (keysRef.current) {
      if (nothing) {
        keysRef.current.textContent = "there is no row for the arrows to walk";
      } else {
        const skipped = seen.unreachable.length
          ? `; ${list(seen.unreachable)} ${seen.unreachable.length === 1 ? "is" : "are"} stepped over`
          : "";
        keysRef.current.textContent = `${plural(seen.rows.length, "row")} in the arrow order${skipped}, and ${
          seen.tabbable.length === 1 ? `one tab stop (${list(seen.tabbable)})` : `${seen.tabbable.length} tab stops`
        }`;
      }
    }

    if (captionRef.current) {
      captionRef.current.textContent = nothing
        ? seen.words
          ? `Nothing matched, so the tree says what the page wrote for it — ${quote(seen.words)} — and nothing else.`
          : "An empty tree with no emptyMessage is a role=\"tree\" region holding nothing: no row, no line of text, no word from the kit."
        : filter.trim().length > 0
          ? `The filter keeps ${plural(seen.rows.length, "row")}; ${
              drawnAsLeaf
                ? drawnAsLeaf === 1
                  ? "one of them is a branch that survived on its own name and is drawn as a plain row — no chevron, nothing under it"
                  : `${drawnAsLeaf} of them are branches that survived on their own name, drawn as plain rows with no chevron and nothing under them`
                : "every row that still has a row under it is open"
            }; what did not match is not hidden, it is not rendered at all.`
          : seen.shut.length > 0
            ? `${plural(seen.rows.length, "row")} on screen, ${
                seen.shut.length === 1 ? "one of them is" : `${seen.shut.length} of them are`
              } shut; the ${counts.leaves} ${counts.leaves === 1 ? "file" : "files"} below stay unrendered until a row opens.`
            : `${plural(counts.rows, "row")} drawn, every branch already open, down to level ${seen.deepest}.`;
    }
  };

  /* The observer lives for the life of the stage, so it has to reach the *current* write-back
   * and not the one from the first render — a stale one pastes yesterday's state over today's
   * the moment a row changes. The spans these write into sit outside the watched subtree, so
   * a report never re-triggers the observer. */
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
        className="max-w-sm rounded-lg border border-neutral-200 p-1 dark:border-neutral-800"
        {...{ [ROOT_ATTR]: "" }}
      >
        <Tree {...props} />
      </div>
      <span hidden ref={treeRef} {...{ [REPORT_ATTR]: TREE_REPORT }} />
      <span hidden ref={chosenRef} {...{ [REPORT_ATTR]: SELECT_REPORT }} />
      <span hidden ref={keysRef} {...{ [REPORT_ATTR]: KEYBOARD_REPORT }} />
      <p className="text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
        The open branches and the chosen rows belong to the tree until the page takes them
        over; the chevron is a pointer-only affordance, and the arrow keys are the other way in.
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
    return "No row here has children, so there is no chevron to click and ArrowLeft has no parent to climb to.";
  if (state.disabledBranch === true)
    return "The unreachable branch keeps its chevron and still swallows the click, and the arrow keys step over it — its files cannot be reached at all.";
  const filter = filterOf(state);
  if (filter.trim().length > 0)
    return "A branch the filter kept only by its own name is drawn as a plain row — no chevron, no children, nothing for ArrowRight to open; every row that kept something below it is already open.";
  if (selectionModeOf(state) === "none")
    return "Nothing is selectable here: a row click, Enter and Space all do nothing until choosing is turned on — the chevron is the only click that lands.";
  if (selectionModeOf(state) === "checkbox")
    return "Tick every file under a branch and the branch fills in by itself, without its own id ever entering the selection.";
  if (selectionModeOf(state) === "single")
    return "Clicking the same row twice keeps it chosen: single replaces the selection, it never clears it.";
  if (startExpandedOf(state) === "all")
    return "Every branch is open, so the chevron is the only pointer way to shut one — and it is aria-hidden and out of the tab order, so the keyboard path is ArrowLeft.";
  return "Tab lands on exactly one row; ArrowDown walks what is drawn, ArrowRight opens a branch and ArrowLeft shuts it again.";
};

/* A new list, a new set of seeds or a new disabled row is a new tree rather than a live
 * edit: which branches the reader opened belong to the data they were handed. */
const Stage = (props: PlaygroundPreviewProps) => (
  <Outline
    key={[
      props.state.dataset,
      props.state.showIcons,
      props.state.disabledBranch,
      props.state.startExpanded,
      props.state.startSelected,
    ].join(":")}
    {...props}
  />
);

export function TreePlayground() {
  const playground = usePlayground(treeConfig);
  return (
    <Playground
      playground={playground}
      code={treeCode}
      preview={Stage}
      filename="OutlineDemo.tsx"
      hint={hintFor}
    />
  );
}

export default TreePlayground;
