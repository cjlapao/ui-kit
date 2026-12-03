import { useEffect, useRef } from "react";
import { AccessMatrix } from "@cjlapao/ui-kit";
import type { AccessMatrixProps } from "@cjlapao/ui-kit";
import {
  Playground,
  usePlayground,
  type PlaygroundPreviewProps,
  type PlaygroundState,
} from "../../shared/playground";
import {
  CAPTION_ATTR,
  CELLS_REPORT,
  COPY,
  FOLD_REPORT,
  GRID_REPORT,
  REPORT_ATTR,
  ROOT_ATTR,
  SELECTORS,
  STAGE_CLASS,
  COMPARISON_LABELS,
  buttonLabelOf,
  cellTextsOf,
  comparisonLabelsOf,
  countsOf,
  dataRowsOf,
  datasetOf,
  emptyCopyOf,
  emptyLineOf,
  foldIsOpen,
  foldNameOf,
  groupRowsOf,
  headerLabelsOf,
  labelsOf,
  limitOf,
  loaderProgressOf,
  loaderTypeOf,
  loadingOf,
  nounsOf,
  permissionsOf,
  stickyBackgroundOf,
  withAuthoredText,
} from "./accessMatrixFixture";
import { accessMatrixCode, accessMatrixConfig, plainProps } from "./accessMatrixPlayground";

const quote = (value: string): string => `“${value}”`;

const plural = (count: number, one: string, many?: string): string =>
  `${count} ${count === 1 ? one : (many ?? `${one}s`)}`;

/** What the rendered grid says about itself, read out of the DOM it just produced. */
type Seen = {
  bands: number;
  shut: string[];
  bodies: number;
  actions: string[];
  button: string | null;
  emptyLine: string;
};

const seenOf = (root: HTMLElement): Seen => {
  const bands = groupRowsOf(root);
  return {
    bands: bands.length,
    shut: bands.filter((row) => !foldIsOpen(row)).map(foldNameOf),
    bodies: dataRowsOf(root).length,
    actions: headerLabelsOf(root).filter((label) => label !== COPY.resourceColumn),
    button: buttonLabelOf(root),
    emptyLine: emptyLineOf(root),
  };
};

/**
 * The preview. The grid keeps its own collapsed-fold and show-more state, so the
 * reader's clicks land inside the component; the hidden spans beside the card, and the
 * line above it, are written back from the DOM the component just produced — which is
 * what the preview test reads, and the only way a caption can stay true to a fold the
 * page does not own.
 */
const Matrix = ({ state }: PlaygroundPreviewProps) => {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const gridRef = useRef<HTMLSpanElement | null>(null);
  const cellsRef = useRef<HTMLSpanElement | null>(null);
  const foldsRef = useRef<HTMLSpanElement | null>(null);
  const captionRef = useRef<HTMLParagraphElement | null>(null);

  const dataset = datasetOf(state);
  const permissions = withAuthoredText(permissionsOf(dataset), cellTextsOf(state));
  const counts = countsOf(dataset);
  const nouns = nounsOf(dataset);
  const labels = labelsOf(state);

  /* The knobs whose value is a class list or a node cannot ride on `plainProps`, so the
   * stage reads them the same way the Code view's `emit` does. */
  const sticky = stickyBackgroundOf(state);
  const progress = loaderProgressOf(state);
  const barOpen = loadingOf(state) && loaderTypeOf(state) === "progress";
  const askedForEmpty = emptyCopyOf(state);
  const comparing = comparisonLabelsOf(state);

  const props: AccessMatrixProps = {
    permissions,
    ...plainProps(state),
    ...(sticky === "transparent" ? { stickyBackground: "bg-transparent" } : {}),
    ...(barOpen && progress !== undefined && progress > 0 ? { loaderProgress: progress } : {}),
    ...(dataset === "none" && askedForEmpty ? { emptyState: askedForEmpty } : {}),
    ...(comparing ? { stateLabels: { ...COMPARISON_LABELS } } : {}),
  };

  const writeBack = (): void => {
    const root = rootRef.current;
    if (!root) return;
    const seen = seenOf(root);
    const hidden = Math.max(0, counts.roles - limitOf(state));
    const noun = nouns.group;
    const itemsNoun = nouns.item;

    if (gridRef.current) {
      const parts: string[] = [];
      if (counts.roles === 0) {
        parts.push(
          `the list was empty and the body answers ${quote(seen.emptyLine || "nothing")}`,
        );
      } else if (seen.bands === 0) {
        parts.push(
          `${plural(counts.roles, noun)} on the list, ${hidden} of them past the limit, so the card shows ${quote(seen.emptyLine || "nothing")} and the button is the only way in`,
        );
      } else {
        parts.push(`${plural(counts.roles, noun, nouns.groups)} on the list`);
        parts.push(`${plural(seen.bands, "fold")} drawn, ${plural(seen.bodies, `${itemsNoun} row`, `${itemsNoun} rows`)} beneath them`);
        parts.push(`${plural(seen.actions.length, `${nouns.action} column`)}: ${seen.actions.map(quote).join(", ")}`);
        if (seen.button) parts.push(`the button below reads ${quote(seen.button)}`);
      }
      gridRef.current.textContent = parts.join("; ");
    }

    if (cellsRef.current) {
      // Counted by the words the marks answer to right now — shipped labels or
      // comparison ones — never by a hardcoded pair the toggle could orphan.
      const granted = root.querySelectorAll(`[aria-label="${labels.yes}"]`).length;
      const partial = root.querySelectorAll(`[aria-label="${labels.partial}"]`).length;
      const refused = root.querySelectorAll(`[aria-label="${labels.no}"]`).length;
      const inapplicable = root.querySelectorAll(`[aria-label="${labels.na}"]`).length;
      const texted = root.querySelectorAll(SELECTORS.texted).length;
      const total = granted + partial + refused + inapplicable + texted;
      const extras: string[] = [];
      if (partial > 0) extras.push(`${partial} carry ${quote(labels.partial)}`);
      if (inapplicable > 0) extras.push(`${inapplicable} carry ${quote(labels.na)}`);
      cellsRef.current.textContent =
        total === 0
          ? "no cell is drawn, so nothing is granted or refused"
          : [
              `${granted} of the ${total} drawn cells carry ${quote(labels.yes)}`,
              ...extras,
              `${refused} carry ${quote(labels.no)}`,
              ...(texted === 0 ? [] : [`and ${texted} say it in words`]),
            ].join(", ");
    }

    if (foldsRef.current) {
      if (seen.bands === 0) {
        foldsRef.current.textContent = "there is no fold to shut";
      } else if (seen.shut.length === 0) {
        foldsRef.current.textContent = `${plural(seen.bands, "fold")} and every one of them is open`;
      } else {
        foldsRef.current.textContent = `${plural(seen.bands, "fold")}, ${seen.shut.length} ${seen.shut.length === 1 ? "is" : "are"} shut (${seen.shut.map((name) => quote(name)).join(", ")})`;
      }
    }

    if (captionRef.current) {
      captionRef.current.textContent =
        counts.roles === 0
          ? "An empty list is still a list: the body answers in the component's own words."
          : loadingOf(state)
            ? loaderTypeOf(state) === "skeleton"
              ? `The same ${plural(counts.roles, noun, nouns.groups)}, standing down behind pulsing placeholders.`
              : `The same ${plural(counts.roles, noun, nouns.groups)}, with the ${loaderTypeOf(state)} treatment laid over them.`
            : seen.bands === 0
              ? `${plural(counts.roles, noun, nouns.groups)} on the list and none of them on the card — the limit has them all, and the button underneath is the only way to them.`
              : seen.shut.length > 0
                ? `${plural(counts.roles, noun, nouns.groups)} on the grid, ${seen.shut.length} of ${seen.bands} ${seen.shut.length === 1 ? "fold" : "folds"} shut to a single row.`
                : seen.bands < counts.roles
                  ? `${plural(counts.roles, noun, nouns.groups)} on the list, ${counts.roles - seen.bands} held back below the card.`
                  : `${plural(counts.roles, noun, nouns.groups)}, one pinned resource column and ${plural(seen.actions.length, "centred column")} per ${nouns.action}.`;
    }
  };

  useEffect(() => {
    writeBack();
  });
  // The observer outlives every render, so it must not hold a render's
  // closure: the words the marks answer to can change without a remount.
  const writeRef = useRef(writeBack);
  writeRef.current = writeBack;
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const observer = new MutationObserver(() => writeRef.current());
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
      <div ref={rootRef} {...{ [ROOT_ATTR]: "" }}>
        <AccessMatrix {...props} />
      </div>
      <span hidden ref={gridRef} {...{ [REPORT_ATTR]: GRID_REPORT }} />
      <span hidden ref={cellsRef} {...{ [REPORT_ATTR]: CELLS_REPORT }} />
      <span hidden ref={foldsRef} {...{ [REPORT_ATTR]: FOLD_REPORT }} />
      <p className="text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
        The folds, the button and every cell are the table underneath: the matrix hands it a derived
        column list and a derived row list, and keeps only the collapsed-fold state for itself.
      </p>
    </div>
  );
};

/** What the controls column says about the state the reader is looking at. */
const hintFor = (state: PlaygroundState): string => {
  const counts = countsOf(datasetOf(state));
  const nouns = nounsOf(datasetOf(state));
  if (counts.roles === 0)
    return "Nothing was handed over: the empty line is the component's own until the page writes its own with emptyState.";
  if (loadingOf(state))
    return "The overlay is laid over the rows the grid already holds — only the skeleton takes them away.";
  const held = counts.roles - limitOf(state);
  if (held === counts.roles)
    return "A limit below one hides every fold: what is left on the card is the empty line, and the button is the only way back.";
  if (held > 0)
    return `The button under the card is the only way to the last ${plural(held, nouns.group, nouns.groups)}: press it and the folds below grow.`;
  if (stickyBackgroundOf(state) === "transparent")
    return "Scroll the body sideways: the pinned column now lets the card's own surface show through it.";
  if (
    String(state.checkTone ?? "inherit") !== "inherit" ||
    String(state.dashTone ?? "inherit") !== "inherit" ||
    String(state.partialTone ?? "inherit") !== "inherit" ||
    String(state.naTone ?? "inherit") !== "inherit"
  )
    return "One mark answers a hue of its own now — the card, the folds, the counts and the button still follow the surface tone.";
  if (comparisonLabelsOf(state))
    return "The cells answer in product words now — the marks keep their shape, the words beside them in the accessibility tree change.";
  if (cellTextsOf(state))
    return "Three cells have stepped out of the icon set: their words are the accessible names now, and the hue only hints which way each leans.";
  if (datasetOf(state) === "products")
    return "It is a comparison now: plans trade marks cell by cell, one entry per feature under each plan, tilde and dot saying what a tick cannot.";
  return "Click a group row and its resources fold away; the chevron, the count and the row's own tint all follow.";
};

/* A new list, a new limit or a new loading treatment is a new grid rather than a live
 * edit: which folds the reader shut belongs to the list they had. */
const Stage = (props: PlaygroundPreviewProps) => (
  <Matrix
    key={[props.state.dataset, props.state.limit, props.state.loading, props.state.loaderType].join(
      ":",
    )}
    {...props}
  />
);

export function AccessMatrixPlayground() {
  const playground = usePlayground(accessMatrixConfig);
  return (
    <Playground
      playground={playground}
      code={accessMatrixCode}
      preview={Stage}
      filename="RolesDemo.tsx"
      hint={hintFor}
    />
  );
}

export default AccessMatrixPlayground;
