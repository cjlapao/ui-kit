import React, {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import { warnIfMissingName } from "../../../common/a11y/warn";
import classNames from "classnames";

import { useIconRenderer } from "../contexts/IconContext";
import { getTreeRowTokens, type TrueColor, type TreeRowVariant } from "../theme/Theme";

export const TREE_SELECTION_MODES = [
  "none",
  "single",
  "multiple",
  "checkbox",
] as const;
export type TreeSelectionMode = (typeof TREE_SELECTION_MODES)[number];

export const TREE_SIZES = ["sm", "md"] as const;
export type TreeSize = (typeof TREE_SIZES)[number];
// The row-fill variant rides the shared theme table; the components only
// speak its name.
export type { TreeRowVariant };

export const TREE_TAG_TONES = [
  "green",
  "red",
  "amber",
  "blue",
  "neutral",
] as const;
export type TreeTagTone = (typeof TREE_TAG_TONES)[number];

/**
 * Where a row's {@link TreeTag} pills wear. `trailing` is the git-panel row:
 * the pills share the label's line, and the truncating name gives up its
 * letters first. `below` gives the name the whole first line and puts the
 * same pills on a line of their own underneath, in a strip that scrolls
 * sideways rather than wrapping or truncating — what a row carrying a status
 * *and* an owner in a narrow drawer needs, because two pills have no business
 * costing a filename its readable half.
 */
export const TREE_TAG_PLACEMENTS = ["trailing", "below"] as const;
export type TreeTagPlacement = (typeof TREE_TAG_PLACEMENTS)[number];

/**
 * A small right-aligned pill on a row — the git-panel vocabulary: a
 * `modified` badge, a `+1` / `−1` pair. Decoration only: tags never affect
 * selection, filtering or activation.
 */
export interface TreeTag {
  /** Pill text, e.g. `"modified"`, `"+1"`, `"−1"`. */
  label: string;
  /** Pill colour. @default "neutral" */
  tone?: TreeTagTone;
  /** Optional tooltip shown on hover. */
  title?: string;
}

export interface TreeItem {
  /** Unique key, used for selection, expansion and keyboard navigation. */
  id: string;
  label: string;
  /** Registry icon name, or a React element. */
  icon?: string | ReactElement;
  children?: TreeItem[];
  disabled?: boolean;
  /**
   * Pills rendered right-aligned after the label — see {@link TreeTag}. The
   * truncating label pushes them to the row's edge; they never truncate and
   * the row's `aria-label` stays the bare label, so tags are decoration a
   * screen reader does not have to parse.
   */
  trailing?: TreeTag[];
}

export interface TreeProps
  extends Omit<
    React.HTMLAttributes<HTMLDivElement>,
    "onChange" | "onSelect" | "onToggle" | "onFilter"
  > {
  /** The hierarchical data. */
  items: TreeItem[];
  /** @default "none" */
  selectionMode?: TreeSelectionMode;
  /** Controlled selection (node ids). */
  selectedIds?: string[];
  /** @default [] */
  defaultSelectedIds?: string[];
  onSelectionChange?: (ids: string[]) => void;
  /** Controlled expansion (node ids). */
  expandedIds?: string[];
  /** @default [] */
  defaultExpandedIds?: string[];
  onExpandedChange?: (ids: string[]) => void;
  /** Fired on every expand/collapse, with the node and its new state. */
  onToggle?: (node: TreeItem, expanded: boolean) => void;
  /**
   * Case-insensitive substring match on labels. Branches that contain a match
   * are shown and rendered expanded while the filter is active.
   */
  filter?: string;
  /** Selection highlight and checkbox colour. @default "blue" */
  tone?: TrueColor;
  /** @default "md" */
  size?: TreeSize;
  /**
   * How a chosen row wears its tone: `soft` is the pale wash, `solid` a
   * full tone fill carrying the kit's glyph-fill ink. Unchosen rows answer
   * hover with the same tone — a paler wash under `soft`, a half-filled
   * preview under `solid`.
   * @default "soft"
   */
  variant?: TreeRowVariant;
  /**
   * Where `TreeItem.trailing` wears: `"trailing"` is today — the pill group
   * right-aligned after the label on the row's one line; `"below"` gives the
   * label the whole first line and puts those same pills on a second line
   * under it, in a strip that scrolls horizontally instead of wrapping. A row
   * with no tags renders identically either way, and a list decides once:
   * rows disagreeing about where their state lives do not read as one list.
   * @default "trailing"
   */
  tagPlacement?: TreeTagPlacement;
  /**
   * Fires when a row is activated: on its double-click, and on Enter over the
   * focused row. Reporting only — the tree decides nothing about what
   * activation means. With {@link rowClickToggles} it forms the row gestures
   * of a file browser.
   * @default undefined
   */
  onActivate?: (node: TreeItem) => void;
  /**
   * A folder row's click opens/shuts it as well as selecting it — the
   * click-to-browse-down gesture. Double-click pairing applies: a quick second
   * click on the same row undoes the first one's fold flip and does not
   * re-select, so a double-click lands exactly where a single click started.
   * The chevron is untouched either way.
   * @default false
   */
  rowClickToggles?: boolean;
  /** Shown when there are no items (or the filter matches nothing). */
  emptyMessage?: ReactNode;
  /** Accessible name for the tree. */
  ariaLabel?: string;
}

interface FlatNode {
  node: TreeItem;
  parent: TreeItem | null;
  depth: number;
  siblings: number;
  pos: number;
}

type TreeSizeTokens = {
  /** The single-line row: the fixed pitch, everything centred on it. */
  row: string;
  /** The two-line row: no fixed height — the two lines and `py-*` decide it —
   *  and top-aligned, which is what lets the leading controls be pinned to
   *  the name's line. An `align-items` pair with `row`, so exactly one of the
   *  two is ever emitted: which of two same-property utilities wins is settled
   *  by Tailwind's stylesheet order, not by the order they are written in. */
  rowStacked: string;
  chevronBox: string;
  /** The same width, the name's line for a height. */
  chevronBoxStacked: string;
  chevronIcon: "xs" | "sm";
  iconSize: "xs" | "sm";
  indent: number;
  basePad: number;
  checkbox: string;
  /** The box keeps its own size — it *is* a drawn border, so unlike the icon
   *  span it cannot be stretched to the line — and is nudged down by half the
   *  difference instead: (20 − 16) / 2 at `md`, (16 − 14) / 2 at `sm`. */
  checkboxStacked: string;
  glyph: string;
  tag: string;
  /** The name's own line box — `text-xs` is 16px, `text-sm` is 20px — so
   *  whatever wears it centres on the label rather than on the row. */
  firstLine: string;
  /** The gap between the name's line and the line the tags wear. */
  tagRow: string;
};

/**
 * Tone → classes as literal strings, the way the kit's other tone treatments
 * are written: the whole class is visible to the build, no dynamic name to
 * miss.
 */
const TAG_TONES: Record<TreeTagTone, string> = {
  green: "bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-400",
  red: "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-400",
  amber:
    "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400",
  blue: "bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400",
  neutral:
    "bg-neutral-200/70 text-neutral-600 dark:bg-neutral-700/60 dark:text-neutral-300",
};

const SIZES: Record<TreeSize, TreeSizeTokens> = {
  sm: {
    row: "items-center h-8 gap-1.5 pr-2 text-xs",
    rowStacked: "items-start py-1 gap-1.5 pr-2 text-xs",
    chevronBox: "h-5 w-5",
    chevronBoxStacked: "h-4 w-5",
    chevronIcon: "xs",
    iconSize: "xs",
    indent: 16,
    basePad: 4,
    checkbox: "h-3.5 w-3.5 rounded-[3px]",
    checkboxStacked: "mt-px h-3.5 w-3.5 rounded-[3px]",
    glyph: "h-2.5 w-2.5",
    tag: "rounded px-1.5 py-px text-[10px] leading-[14px]",
    firstLine: "h-4",
    tagRow: "mt-0.5",
  },
  md: {
    row: "items-center h-9 gap-2 pr-2.5 text-sm",
    rowStacked: "items-start py-1.5 gap-2 pr-2.5 text-sm",
    chevronBox: "h-6 w-6",
    chevronBoxStacked: "h-5 w-6",
    chevronIcon: "sm",
    iconSize: "sm",
    indent: 20,
    basePad: 8,
    checkbox: "h-4 w-4 rounded",
    checkboxStacked: "mt-0.5 h-4 w-4 rounded",
    glyph: "h-3 w-3",
    tag: "rounded-md px-2 py-px text-xs leading-[16px]",
    firstLine: "h-5",
    tagRow: "mt-1",
  },
};

/**
 * The bar is hidden with `ScrollArea`'s own string, so the row pays no height
 * for the possibility of scrolling and nobody re-derives the recipe.
 */
const TAG_STRIP =
  "flex min-w-0 items-center gap-1 overflow-x-auto " +
  "[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden";

/**
 * `ScrollArea`'s panel fade is 24px. An `md` pill is 18px tall, so a quarter
 * of that fade is already a quarter of the pill: the strip fades sooner.
 */
const TAG_FADE_PX = 12;
const TAG_FADE = `${TAG_FADE_PX / 16}rem`;

/**
 * The second line of a stacked row: one unwrappable line of pills that scrolls
 * sideways. The pills keep `shrink-0 whitespace-nowrap`, so an over-long set
 * becomes a scroll — never a second pill row, and never a clipped word. That
 * is the point of stacking: these pills are the reason the name was losing
 * letters, so they do not get to take any more of it.
 *
 * Its only state is which edge has content behind it, and the fade is drawn on
 * that edge alone — a strip whose pills all fit is not dressed up as
 * scrollable.
 *
 * A component rather than markup inside `renderNode` because measuring needs
 * hooks and `renderNode` is a plain function called in a loop.
 *
 * Pointer and wheel only. No tab stop: the tree's roving tabindex owns the
 * keyboard, and a focusable strip in every row would fork arrow navigation
 * into a maze. No wheel translation either — turning a vertical wheel into a
 * horizontal scroll would steal the tree's own scrolling whenever the pointer
 * happened to rest on a pill.
 */
const TagStrip: React.FC<{
  tags: TreeTag[];
  tagClass: string;
  tagRow: string;
}> = ({ tags, tagClass, tagRow }) => {
  const stripRef = useRef<HTMLSpanElement | null>(null);
  const [edges, setEdges] = useState({ start: true, end: true });

  const measure = useCallback((): void => {
    const strip = stripRef.current;
    if (!strip) return;
    const max = strip.scrollWidth - strip.clientWidth;
    // Nothing overflowing is the same answer as scrolled to either end: no
    // fade anywhere. The 1px slack is for sub-pixel layouts, where the two
    // measurements never agree exactly.
    const next = {
      start: strip.scrollLeft <= 0,
      end: max <= 1 || strip.scrollLeft >= max - 1,
    };
    setEdges((prev) =>
      prev.start === next.start && prev.end === next.end ? prev : next,
    );
  }, []);

  useEffect(() => {
    const strip = stripRef.current;
    if (!strip) return;
    measure();
    if (typeof ResizeObserver === "undefined") return;
    // The panel resizes under the rows, and a strip that has just been given
    // room back has to learn it: the fade is a claim about the content, so it
    // follows the content.
    const observer = new ResizeObserver(measure);
    observer.observe(strip);
    return () => observer.disconnect();
  }, [measure, tags]);

  // Each fade is its own gradient running *in from* the edge that hides
  // something — transparent at the edge, solid a fade's width in, and solid
  // thereafter because a gradient holds its last stop's colour. Two of them
  // have to intersect (union would hide nothing), which is why this is a list
  // and not one string: the same two-axis recipe `ScrollArea`'s viewport uses.
  const fades: string[] = [];
  if (!edges.start) {
    fades.push(`linear-gradient(to right, transparent 0, #000 ${TAG_FADE})`);
  }
  if (!edges.end) {
    fades.push(`linear-gradient(to left, transparent 0, #000 ${TAG_FADE})`);
  }

  return (
    <span
      ref={stripRef}
      data-slot="tree-tag-strip"
      onScroll={measure}
      className={classNames(TAG_STRIP, tagRow)}
      style={
        fades.length === 0
          ? undefined
          : {
              maskImage: fades.join(", "),
              WebkitMaskImage: fades.join(", "),
              ...(fades.length > 1
                ? {
                    maskComposite: "intersect",
                    WebkitMaskComposite: "source-in",
                  }
                : null),
            }
      }
    >
      {tags.map((tag, index) => (
        <span
          key={`${tag.label}-${index}`}
          title={tag.title}
          className={classNames(
            "shrink-0 whitespace-nowrap font-medium",
            tagClass,
            TAG_TONES[tag.tone ?? "neutral"],
          )}
        >
          {tag.label}
        </span>
      ))}
    </span>
  );
};

/**
 * Every id that carries children, in tree order — handy for "expand all".
 */
export const collectExpandableIds = (items: TreeItem[]): string[] => {
  const ids: string[] = [];
  const walk = (list: TreeItem[]): void => {
    for (const item of list) {
      if (item.children?.length) {
        ids.push(item.id);
        walk(item.children);
      }
    }
  };
  walk(items);
  return ids;
};

/**
 * How close together two clicks on the same row must be to count as one
 * double-click rather than two single clicks — the browser fires `click` for
 * both halves of the pair before it fires `dblclick`, so the row's click
 * handler has to pair them itself. Comfortably inside the OS double-click
 * threshold (~500 ms) yet far enough out that deliberate double clicks still
 * pair.
 */
const DBLCLICK_PAIR_MS = 250;

/**
 * Displays hierarchical data with expand/collapse, single/multiple/checkbox
 * selection, a case-insensitive filter and full roving-keyboard navigation.
 *
 * State is controlled through `expandedIds` / `selectedIds`; without them the
 * component keeps its own state seeded from the `default*` props.
 */
export const Tree: React.FC<TreeProps> = ({
  items,
  selectionMode = "none",
  selectedIds,
  defaultSelectedIds,
  onSelectionChange,
  expandedIds,
  defaultExpandedIds,
  onExpandedChange,
  onToggle,
  onActivate,
  rowClickToggles = false,
  filter,
  tone = "blue",
  size = "md",
  variant = "soft",
  tagPlacement = "trailing",
  emptyMessage,
  ariaLabel,
  className,
  style,
  ...rest
}) => {
  // a11y (P1-2): the role="tree" container needs an accessible name.
  warnIfMissingName("Tree", ariaLabel);
  const renderIcon = useIconRenderer();
  const uid = useId().replace(/:/g, "");
  const sizeTokens = SIZES[size];

  const [internalSelected, setInternalSelected] = useState<string[]>(
    defaultSelectedIds ?? [],
  );
  const [internalExpanded, setInternalExpanded] = useState<string[]>(
    defaultExpandedIds ?? [],
  );
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const rowRefs = useRef(new Map<string, HTMLDivElement | null>());
  // The first click of a potential double-click pair, per row: a second click
  // on the same row inside the window is the pair's tail, not a new click.
  const clickPairRef = useRef<{
    id: string;
    time: number;
    toggled: boolean;
  } | null>(null);

  const selectedSet = useMemo(
    () => new Set(selectedIds ?? internalSelected),
    [selectedIds, internalSelected],
  );
  const expandedSet = useMemo(
    () => new Set(expandedIds ?? internalExpanded),
    [expandedIds, internalExpanded],
  );

  const { nodeMap, descendantIds } = useMemo(() => {
    const nodeMap = new Map<string, TreeItem>();
    const descendantIds = new Map<string, Set<string>>();

    const collectDescendants = (list: TreeItem[]): Set<string> => {
      const out = new Set<string>();
      for (const item of list) {
        out.add(item.id);
        if (item.children?.length) {
          for (const id of collectDescendants(item.children)) out.add(id);
        }
      }
      return out;
    };

    const register = (list: TreeItem[]): void => {
      for (const item of list) {
        nodeMap.set(item.id, item);
        descendantIds.set(
          item.id,
          item.children?.length ? collectDescendants(item.children) : new Set(),
        );
        if (item.children?.length) register(item.children);
      }
    };
    register(items);
    return { nodeMap, descendantIds };
  }, [items]);

  const filterText = (filter ?? "").trim().toLowerCase();
  const filterActive = filterText.length > 0;

  const visibleIds = useMemo(() => {
    if (!filterActive) return null;
    const out = new Set<string>();
    const scan = (node: TreeItem): boolean => {
      const selfMatch = node.label.toLowerCase().includes(filterText);
      let childMatch = false;
      if (node.children?.length) {
        for (const child of node.children) {
          if (scan(child)) childMatch = true;
        }
      }
      if (selfMatch || childMatch) out.add(node.id);
      return selfMatch || childMatch;
    };
    for (const item of items) scan(item);
    return out;
  }, [items, filterActive, filterText]);

  const visibleChildrenOf = (node: TreeItem): TreeItem[] => {
    const children = node.children ?? [];
    if (!visibleIds) return children;
    return children.filter((child) => visibleIds.has(child.id));
  };

  const isExpandedForRender = (node: TreeItem): boolean => {
    if (!node.children?.length) return false;
    if (filterActive) return visibleChildrenOf(node).length > 0;
    return expandedSet.has(node.id);
  };

  const flat = useMemo(() => {
    const out: FlatNode[] = [];
    const walk = (
      list: TreeItem[],
      depth: number,
      parent: TreeItem | null,
    ): void => {
      const visible = visibleIds
        ? list.filter((node) => visibleIds.has(node.id))
        : list;
      visible.forEach((node, index) => {
        out.push({
          node,
          parent,
          depth,
          siblings: visible.length,
          pos: index + 1,
        });
        if (isExpandedForRender(node)) {
          walk(visibleChildrenOf(node), depth + 1, node);
        }
      });
    };
    walk(items, 0, null);
    return out;
  }, [items, visibleIds, expandedSet, filterActive]);

  const focusNode = (id: string): void => {
    setFocusedId(id);
    rowRefs.current.get(id)?.focus();
  };

  const rovingId = useMemo(() => {
    if (focusedId) {
      const known = flat.find((entry) => entry.node.id === focusedId);
      if (known && !known.node.disabled) return focusedId;
    }
    const firstSelected = flat.find(
      (entry) => selectedSet.has(entry.node.id) && !entry.node.disabled,
    );
    const firstEnabled = flat.find((entry) => !entry.node.disabled);
    return (firstSelected ?? firstEnabled)?.node.id ?? null;
  }, [focusedId, flat, selectedSet]);

  const emitSelected = (next: string[]): void => {
    if (selectedIds === undefined) setInternalSelected(next);
    onSelectionChange?.(next);
  };

  const toggleSelect = (id: string): void => {
    if (selectionMode === "none") return;
    const next =
      selectionMode === "single"
        ? [id]
        : selectedSet.has(id)
          ? [...selectedSet].filter((entry) => entry !== id)
          : [...selectedSet, id];
    emitSelected(next);
  };

  const emitExpanded = (next: string[]): void => {
    if (expandedIds === undefined) setInternalExpanded(next);
    onExpandedChange?.(next);
  };

  const expandNode = (id: string): void => {
    if (expandedSet.has(id)) return;
    emitExpanded([...expandedSet, id]);
    onToggle?.(nodeMap.get(id)!, true);
  };

  const collapseNode = (id: string): void => {
    if (!expandedSet.has(id)) return;
    emitExpanded([...expandedSet].filter((entry) => entry !== id));
    onToggle?.(nodeMap.get(id)!, false);
  };

  const toggleExpand = (id: string): void => {
    if (expandedSet.has(id)) {
      collapseNode(id);
    } else {
      expandNode(id);
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>): void => {
    const list = flat.filter((entry) => !entry.node.disabled);
    if (!list.length) return;

    // The keydown came from whatever row holds focus, so prefer the event
    // target over the tracked focus state (which lags a beat in jsdom and
    // after rapid moves).
    const target = event.target as HTMLElement | null;
    const targetId =
      target && target !== event.currentTarget
        ? target.closest<HTMLElement>("[data-tree-id]")?.dataset.treeId ?? null
        : null;

    let index = targetId
      ? list.findIndex((entry) => entry.node.id === targetId)
      : -1;
    if (index === -1) {
      const currentId = focusedId ?? rovingId;
      index = list.findIndex((entry) => entry.node.id === currentId);
    }
    const current = index >= 0 ? list[index] : null;

    const focusIndex = (target: number): void => {
      const entry = list[target];
      if (entry) focusNode(entry.node.id);
    };

    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        if (current) focusIndex(Math.min(index + 1, list.length - 1));
        else focusIndex(0);
        break;
      case "ArrowUp":
        event.preventDefault();
        if (current) focusIndex(Math.max(index - 1, 0));
        else focusIndex(list.length - 1);
        break;
      case "Home":
        event.preventDefault();
        focusIndex(0);
        break;
      case "End":
        event.preventDefault();
        focusIndex(list.length - 1);
        break;
      case "ArrowRight": {
        event.preventDefault();
        if (!current) {
          focusIndex(0);
          break;
        }
        const node = current.node;
        if (node.children?.length && !isExpandedForRender(node)) {
          if (!filterActive) expandNode(node.id);
        } else if (node.children?.length) {
          const firstChild = visibleChildrenOf(node)[0];
          if (firstChild) focusNode(firstChild.id);
        }
        break;
      }
      case "ArrowLeft": {
        event.preventDefault();
        if (!current) break;
        const node = current.node;
        if (
          node.children?.length &&
          isExpandedForRender(node) &&
          !filterActive
        ) {
          collapseNode(node.id);
        } else if (current.parent) {
          focusNode(current.parent.id);
        }
        break;
      }
      case "Enter":
      case " ": {
        event.preventDefault();
        const id = current?.node.id ?? (targetId ?? focusedId ?? rovingId);
        if (id && selectionMode !== "none") toggleSelect(id);
        // Enter activates as well as selects — Space stays pure selection, so
        // a keyboard user always keeps a gesture that only chooses.
        if (event.key === "Enter" && current) onActivate?.(current.node);
        break;
      }
      default:
        break;
    }
  };

  const topVisible = visibleIds
    ? items.filter((node) => visibleIds.has(node.id))
    : items;

  const showEmpty = topVisible.length === 0;
  if (showEmpty && emptyMessage) {
    return (
      <div
        role="tree"
        aria-label={ariaLabel}
        className={classNames("flex w-full flex-col", className)}
        style={style}
        {...rest}
      >
        <div className="px-2 py-6 text-center text-sm text-neutral-400 dark:text-neutral-500">
          {emptyMessage}
        </div>
      </div>
    );
  }

  const checkboxActive = `border-${tone}-500 bg-${tone}-700 dark:border-${tone}-400 dark:bg-${tone}-400`;
  const checkboxResting =
    "border-neutral-300 bg-white dark:border-neutral-600 dark:bg-neutral-900";
  const checkboxGlyph = "text-white dark:text-neutral-950";
  // The row's whole tone surface — chosen fill and hued hover — from the
  // shared ladder; `soft` is exactly what this component shipped before the
  // variant existed, so the default path paints identically.
  const rowTokens = getTreeRowTokens(tone, variant);

  const renderNode = (
    node: TreeItem,
    depth: number,
    siblings: number,
    pos: number,
  ): ReactElement => {
    const kids = visibleChildrenOf(node);
    const hasChildren = kids.length > 0;
    const expanded = isExpandedForRender(node);
    const isDisabled = Boolean(node.disabled);
    // The layout switch, per row: `"below"` only means anything to a row that
    // actually carries pills, and an untagged row keeps the single-line pitch
    // it has always had — a list with nothing to report must not grow.
    const stacked = tagPlacement === "below" && Boolean(node.trailing?.length);
    // A branch reads as fully checked once every child (transitively) is —
    // the same derived state PrimeVue shows, so checking the leaves checks
    // the parent visually without the parent key ever entering the value.
    const isFullyChecked = (branch: TreeItem): boolean => {
      if (selectedSet.has(branch.id)) return true;
      if (!branch.children?.length) return false;
      return branch.children.every((child) => isFullyChecked(child));
    };
    const hasCheckedDescendant = [...(descendantIds.get(node.id) ?? [])].some(
      (id) => selectedSet.has(id),
    );
    const checkboxState: "true" | "mixed" | "false" | undefined =
      selectionMode === "checkbox"
        ? isFullyChecked(node)
          ? "true"
          : hasCheckedDescendant
            ? "mixed"
            : "false"
        : undefined;
    const isSelected =
      selectionMode === "checkbox"
        ? checkboxState === "true"
        : selectedSet.has(node.id);
    const selectedByMode = selectionMode !== "none" && isSelected;
    const rowId = `${uid}-row-${node.id}`;
    // On a solid-filled row the active checkbox would wear the row's own
    // fill and vanish into the bar. Flip it there — a white disc (near-black
    // in dark) carrying the tone as ink, the way native controls invert on a
    // selected row. Unchosen rows never invert: their box keeps the tone.
    const solidInvert = variant === "solid" && selectedByMode;
    const rowCheckboxActive = solidInvert
      ? "border-white/70 bg-white dark:border-neutral-500 dark:bg-neutral-950"
      : checkboxActive;
    const rowCheckboxGlyph = solidInvert
      ? `text-${tone}-700 dark:text-${tone}-400`
      : checkboxGlyph;

    return (
      <div key={node.id} role="presentation">
        {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events -- keyboard activation lives on the tree container (roving tabindex + arrow keys) */}
        <div
          ref={(el) => {
            if (el) {
              rowRefs.current.set(node.id, el);
            } else {
              rowRefs.current.delete(node.id);
            }
          }}
          role="treeitem"
          id={rowId}
          aria-level={depth + 1}
          aria-setsize={siblings}
          aria-posinset={pos}
          aria-expanded={hasChildren ? expanded : undefined}
          aria-selected={
            selectionMode === "single" || selectionMode === "multiple"
              ? selectedSet.has(node.id)
              : undefined
          }
          aria-checked={checkboxState}
          aria-disabled={isDisabled || undefined}
          aria-label={node.label}
          data-tree-id={node.id}
          tabIndex={rovingId === node.id ? 0 : -1}
          className={classNames(
            // my-0.5 keeps a sliver of track between stacked rows: without it
            // two selected neighbours fuse into one block and read as a
            // single row. select-none: rows are activated by double-click,
            // and a browser that answers that gesture by painting the label
            // selected turns the next click into a drag-clear instead of a
            // fold — the row answers, the text never does.
            // The alignment lives in the size token, not here: `items-center`
            // and `items-start` are one property and must never both be
            // emitted, and which of them wins is settled by Tailwind's
            // stylesheet order rather than by the order written here.
            "my-0.5 flex w-full min-w-0 cursor-default select-none rounded-md transition-colors focus:outline-none",
            stacked ? sizeTokens.rowStacked : sizeTokens.row,
            selectedByMode
              ? rowTokens.selected
              : rowTokens.hover,
            "focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-neutral-400 dark:focus-visible:ring-neutral-500",
            isDisabled && "cursor-not-allowed opacity-50",
          )}
          style={{ paddingLeft: sizeTokens.basePad + depth * sizeTokens.indent }}
          onClick={() => {
            if (isDisabled) return;
            setFocusedId(node.id);
            if (rowClickToggles) {
              const now = Date.now();
              const last = clickPairRef.current;
              if (
                last !== null &&
                last.id === node.id &&
                now - last.time <= DBLCLICK_PAIR_MS
              ) {
                // The pair's tail is not a new click: selection stays as the
                // first click left it, and the fold flip it applied is undone
                // — a double-click that activates must not also leave the row
                // open or shut.
                clickPairRef.current = null;
                if (last.toggled) toggleExpand(node.id);
                return;
              }
              const toggled = hasChildren && !filterActive;
              if (toggled) toggleExpand(node.id);
              clickPairRef.current = { id: node.id, time: now, toggled };
            }
            toggleSelect(node.id);
          }}
          onDoubleClick={() => {
            // Enter activates too (handleKeyDown); this is the pointer half.
            if (!onActivate || isDisabled) return;
            setFocusedId(node.id);
            onActivate(node);
          }}
          onFocus={() => setFocusedId(node.id)}
        >
          {hasChildren ? (
            // Pointer-only affordance: hidden from assistive tech and out of
            // the tab order on purpose — the row exposes aria-expanded and
            // arrow keys (Left/Right) toggle expansion for keyboard users.
            <button
              type="button"
              tabIndex={-1}
              aria-hidden="true"
              onClick={(event) => {
                event.stopPropagation();
                if (isDisabled) return;
                setFocusedId(node.id);
                toggleExpand(node.id);
              }}
              className={classNames(
                // outline-none: a click leaves DOM focus on this button, and
                // the UA ring would stack a second, mis-sized focus box on
                // top of the row's own ring. The row carries the focus
                // affordance; this button is aria-hidden and unreachable by
                // keyboard, so there is nothing for the ring to serve.
                "grid shrink-0 place-items-center rounded text-neutral-400 outline-none transition-colors hover:bg-neutral-200/60 hover:text-neutral-600 dark:text-neutral-500 dark:hover:bg-neutral-700/50 dark:hover:text-neutral-300",
                stacked ? sizeTokens.chevronBoxStacked : sizeTokens.chevronBox,
              )}
            >
              {/* Flex, not a bare inline span: an inline-level box would put
                  the icon on the text baseline, and the offset it gains there
                  turns into a sideways shift once rotate-90 swings it. */}
              <span
                className={classNames(
                  "flex items-center justify-center transition-transform duration-150",
                  expanded && "rotate-90",
                )}
              >
                {renderIcon("ChevronRight", sizeTokens.chevronIcon)}
              </span>
            </button>
          ) : (
            <span
              aria-hidden="true"
              className={classNames(
                "shrink-0",
                stacked ? sizeTokens.chevronBoxStacked : sizeTokens.chevronBox,
              )}
            />
          )}
          {selectionMode === "checkbox" && (
            <span
              aria-hidden="true"
              className={classNames(
                "grid shrink-0 place-items-center border transition-colors",
                stacked ? sizeTokens.checkboxStacked : sizeTokens.checkbox,
                checkboxState === "true" || checkboxState === "mixed"
                  ? rowCheckboxActive
                  : checkboxResting,
              )}
            >
              {(checkboxState === "true" || checkboxState === "mixed") && (
                <svg
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={classNames(
                    sizeTokens.glyph,
                    rowCheckboxGlyph,
                  )}
                >
                  {checkboxState === "mixed" ? (
                    <path d="M4 8h8" />
                  ) : (
                    <path d="M3.5 8.5 6.5 11.5 12.5 4.5" />
                  )}
                </svg>
              )}
            </span>
          )}
          {node.icon != null && (
            <span
              className={classNames(
                "flex shrink-0 items-center",
                // The icon answers to the name, not to the row: given the
                // name's line box, it centres on the label instead of drifting
                // to the seam between the two lines.
                stacked && sizeTokens.firstLine,
                selectedByMode
                  ? `text-${tone}-600 dark:text-${tone}-400`
                  : "text-neutral-500 dark:text-neutral-400",
              )}
            >
              {renderIcon(node.icon, sizeTokens.iconSize)}
            </span>
          )}
          {stacked ? (
            // The two-line row. The column inherits the row's `paddingLeft`,
            // so the strip starts under the name at every depth rather than
            // under the chevron — the disclosure belongs to the item, not to
            // its tags.
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate">{node.label}</span>
              <TagStrip
                tags={node.trailing ?? []}
                tagClass={sizeTokens.tag}
                tagRow={sizeTokens.tagRow}
              />
            </span>
          ) : (
            <span className="min-w-0 flex-1 truncate">{node.label}</span>
          )}
          {!stacked && node.trailing?.length ? (
            // The label's flex-1 already reserves the slack; ml-auto is the
            // belt-and-braces that keeps the pills anchored even if a future
            // row layout shrinks the label's claim. shrink-0 on each pill:
            // when the row runs out of room it is the name that loses
            // letters, never the state it reports.
            <span className="ml-auto flex shrink-0 items-center gap-1">
              {node.trailing.map((tag, index) => (
                <span
                  key={`${tag.label}-${index}`}
                  title={tag.title}
                  className={classNames(
                    "shrink-0 whitespace-nowrap font-medium",
                    sizeTokens.tag,
                    TAG_TONES[tag.tone ?? "neutral"],
                  )}
                >
                  {tag.label}
                </span>
              ))}
            </span>
          ) : null}
        </div>
        {hasChildren && expanded && (
          // Flex, like the tree container itself, so the rows' my-0.5 stays a
          // true gap: block flow would collapse two neighbours' margins into
          // one and make the depth rhythm depend on nesting.
          <div role="group" aria-labelledby={rowId} className="flex w-full flex-col">
            {kids.map((child, i) =>
              renderNode(child, depth + 1, kids.length, i + 1),
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      role="tree"
      aria-label={ariaLabel}
      aria-multiselectable={
        selectionMode === "multiple" || selectionMode === "checkbox"
          ? true
          : undefined
      }
      // Programmatic focus stop for the tree (the treeitems carry the roving
      // tabindex; the container is not a tab stop).
      tabIndex={-1}
      onKeyDown={handleKeyDown}
      className={classNames("flex w-full flex-col", className)}
      style={style}
      {...rest}
    >
      {topVisible.map((node, i) =>
        renderNode(node, 0, topVisible.length, i + 1),
      )}
    </div>
  );
};

Tree.displayName = "Tree";

export default Tree;
