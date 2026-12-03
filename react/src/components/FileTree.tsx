import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
} from "react";
import classNames from "classnames";
import { isDev } from "../../../common/i18n/warn";

import { useIconRenderer } from "../contexts/IconContext";
import type { TrueColor } from "../theme/Theme";
import { Tree, type TreeItem, type TreeSelectionMode, type TreeSize } from "./Tree";

export interface FileTreeQuickLink {
  /**
   * Id of the node clicking re-roots to. An id the tree does not know — or
   * cannot reach because it lives above `topId` — renders the chip disabled
   * rather than broken.
   */
  id: string;
  label: string;
  /** Registry icon name, or a React element. */
  icon?: string | ReactElement;
}

export interface FileTreeProps {
  /** The whole hierarchy — the same shape `Tree` consumes. */
  items: TreeItem[];
  /** Controlled: the folder whose contents are shown. null/omitted = the top. */
  currentId?: string | null;
  /** @default undefined (uncontrolled) */
  defaultCurrentId?: string;
  /** Reports every re-root the component makes; null = at the top. */
  onCurrentChange?: (id: string | null) => void;
  /** Labeled chips right-aligned in the header; clicking re-roots to the node. */
  quickLinks?: FileTreeQuickLink[];
  /**
   * The page's own open handler. Present ⇒ it owns double-click/Enter on
   * folders (no automatic re-root) and is the file-open callback; absent ⇒
   * double-clicking a folder enters it.
   */
  onActivate?: (node: TreeItem) => void;
  /**
   * The outermost folder the tree may ever show — the ceiling of the whole
   * component. `↑` is disabled there, a `currentId` above it is clamped down,
   * and a quick link outside its subtree renders disabled. Its label is the
   * bold header name at the top; the node itself never appears as a row.
   * Unset (or unknown) ⇒ the top of `items` is the boundary.
   */
  topId?: string;
  /**
   * Bold header name while at the implicit top — only reachable when `topId`
   * is unset, since an explicit boundary names itself.
   */
  rootLabel?: string;
  /** Accessible name of the header toolbar. @default "File navigation" */
  headerAriaLabel?: string;
  /** Accessible name of the up button. @default "Go up one level" */
  upLabel?: string;
  /** @default "none" */
  selectionMode?: TreeSelectionMode;
  selectedIds?: string[];
  /** @default [] */
  defaultSelectedIds?: string[];
  onSelectionChange?: (ids: string[]) => void;
  /** Controlled expansion (node ids), passed straight to the inner Tree. */
  expandedIds?: string[];
  /** @default [] */
  defaultExpandedIds?: string[];
  onExpandedChange?: (ids: string[]) => void;
  onToggle?: (node: TreeItem, expanded: boolean) => void;
  /** Filters within the current folder — see `Tree.filter`. */
  filter?: string;
  /** @default "blue" */
  tone?: TrueColor;
  /** @default "md" */
  size?: TreeSize;
  /** Shown in place of the rows when the current folder has nothing to show. */
  emptyMessage?: ReactNode;
  /** Accessible name of the tree region — `Tree` warns when it is missing. */
  ariaLabel?: string;
  className?: string;
  style?: CSSProperties;
}

/** Header geometry tracks the row pitch, the way Tree's SIZES do. */
const HEADER = {
  sm: {
    bar: "h-8 gap-1.5 px-1",
    button: "h-5 w-5",
    icon: "xs" as const,
    name: "text-xs",
    chip: "h-6 gap-1 px-2 text-xs",
  },
  md: {
    bar: "h-9 gap-2 px-1.5",
    button: "h-6 w-6",
    icon: "sm" as const,
    name: "text-sm",
    chip: "h-7 gap-1.5 px-2.5 text-xs",
  },
};

// The neutral, never-tone treatment the rows already follow for hover chrome.
const CONTROL_REST =
  "text-neutral-400 transition-colors hover:bg-neutral-200/60 hover:text-neutral-600 dark:text-neutral-500 dark:hover:bg-neutral-700/50 dark:hover:text-neutral-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400 dark:focus-visible:ring-neutral-500 disabled:cursor-not-allowed disabled:opacity-50";

// Mirrors the local-warn shape of CustomColorSwatches: one warning per
// condition, dev only, never throws.
const warned = new Set<string>();
function devWarnOnce(id: string, message: string): void {
  if (!isDev()) return;
  if (warned.has(id)) return;
  warned.add(id);
  console.warn(`[ui-kit] ${message}`);
}

/** Test helper: clear the dedupe set between tests. */
export function resetFileTreeWarned(): void {
  warned.clear();
}

/**
 * A file browser built on `Tree`: a header strip (up button, the bold name of
 * the folder being viewed, quick-link chips) over the contents of the current
 * folder. Going up re-roots the tree to the parent — file-manager view, only
 * the current folder's subtree is on screen — and `topId` is the ceiling the
 * browser can never climb past.
 *
 * All hierarchy gestures are `Tree`'s: single click selects (folders also
 * open/shut), double-click or Enter activates, the chevron only expands.
 * `onActivate` hands activation to the page; without it, a folder activates
 * by being entered.
 */
export const FileTree: React.FC<FileTreeProps> = ({
  items,
  currentId,
  defaultCurrentId,
  onCurrentChange,
  quickLinks,
  onActivate,
  topId,
  rootLabel,
  headerAriaLabel = "File navigation",
  upLabel = "Go up one level",
  selectionMode = "none",
  selectedIds,
  defaultSelectedIds,
  onSelectionChange,
  expandedIds,
  defaultExpandedIds,
  onExpandedChange,
  onToggle,
  filter,
  tone = "blue",
  size = "md",
  emptyMessage,
  ariaLabel,
  className,
  style,
}) => {
  const renderIcon = useIconRenderer();
  const tokens = HEADER[size];

  const [internalCurrent, setInternalCurrent] = useState<string | null>(
    defaultCurrentId ?? null,
  );

  // One walk gives every node its ancestors — the map answers both "can we
  // reach this id from under the ceiling" and "who is this folder's parent".
  const index = useMemo(() => {
    const entries = new Map<string, { node: TreeItem; ancestors: string[] }>();
    const walk = (list: TreeItem[], ancestors: string[]): void => {
      for (const item of list) {
        entries.set(item.id, { node: item, ancestors });
        if (item.children?.length) walk(item.children, [...ancestors, item.id]);
      }
    };
    walk(items, []);
    return entries;
  }, [items]);

  // A ceiling that does not exist cannot constrain: unknown topId behaves
  // like unset, loudly once.
  const boundaryId = topId && index.has(topId) ? topId : null;
  if (topId && !index.has(topId)) {
    devWarnOnce(
      "file-tree-unknown-top-id",
      `FileTree: topId "${topId}" matches no node in items; the whole tree is browsable.`,
    );
  }

  const isReachable = (id: string): boolean => {
    const entry = index.get(id);
    if (!entry) return false;
    return (
      boundaryId === null ||
      id === boundaryId ||
      entry.ancestors.includes(boundaryId)
    );
  };

  // The clamp is a property of what renders, not of who controls the value:
  // a controlled currentId above the ceiling is reported by the page but
  // never obeyed.
  const rawCurrent = currentId !== undefined ? currentId : internalCurrent;
  let effective: string | null = boundaryId;
  if (rawCurrent != null) {
    if (isReachable(rawCurrent)) {
      effective = rawCurrent;
    } else if (index.has(rawCurrent)) {
      devWarnOnce(
        "file-tree-current-above-boundary",
        `FileTree: currentId "${rawCurrent}" lives above topId "${boundaryId}"; clamped to the boundary.`,
      );
    }
    // An unknown id is inert: the boundary shows, quietly.
  }

  const currentEntry = effective != null ? index.get(effective) : undefined;
  const atTop = effective === null || effective === boundaryId;
  const headerName = currentEntry
    ? currentEntry.node.label
    : boundaryId
      ? index.get(boundaryId)?.node.label
      : rootLabel;
  const headerIcon = currentEntry
    ? currentEntry.node.icon
    : boundaryId
      ? index.get(boundaryId)?.node.icon
      : undefined;

  const goTo = (next: string | null): void => {
    if (next === effective) return;
    if (currentId === undefined) setInternalCurrent(next);
    onCurrentChange?.(next);
  };

  const parentOf = index.get(effective ?? "");
  const parentId =
    effective != null && parentOf
      ? parentOf.ancestors[parentOf.ancestors.length - 1] ?? null
      : null;

  const handleUp = (): void => {
    if (atTop) return;
    goTo(parentId);
  };

  const handleActivate = (node: TreeItem): void => {
    if (onActivate) {
      onActivate(node);
      return;
    }
    // Without a page handler, activating a folder means entering it — the
    // file-browser default. A file activates into nothing.
    if (node.children?.length && isReachable(node.id)) goTo(node.id);
  };

  // The announcement path: a re-root while the rows hold focus lands focus on
  // the first enabled row, so the new contents are read. A re-root from the
  // header leaves focus on the button, as any toolbar does. The flag has to
  // be remembered, not read from document.activeElement: by the time the
  // effect runs the old rows are unmounted and focus has bounced to body.
  const treeWrapRef = useRef<HTMLDivElement | null>(null);
  const treeHadFocusRef = useRef(false);
  const previousEffective = useRef(effective);
  useEffect(() => {
    if (previousEffective.current === effective) return;
    previousEffective.current = effective;
    if (!treeHadFocusRef.current) return;
    treeWrapRef.current
      ?.querySelector<HTMLElement>(
        '[role="treeitem"]:not([aria-disabled="true"])',
      )
      ?.focus();
  }, [effective]);

  return (
    <div
      className={classNames("flex w-full min-w-0 flex-col", className)}
      style={style}
    >
      <div
        role="toolbar"
        aria-label={headerAriaLabel}
        className={classNames(
          // select-none: the bar answers double-clicks with navigation and
          // clicks with jumps — a gesture that painted the folder name or a
          // chip label selected would be the bar misbehaving as prose.
          "items-center border-b border-neutral-200/80 dark:border-neutral-800",
          "flex select-none",
          tokens.bar,
        )}
      >
        <button
          type="button"
          aria-label={upLabel}
          disabled={atTop}
          onClick={handleUp}
          className={classNames(
            "grid shrink-0 place-items-center rounded-md",
            CONTROL_REST,
            tokens.button,
          )}
        >
          {/* Same flex-not-inline reasoning as Tree's chevron: an inline box
              would put the glyph on the text baseline and the rotation would
              swing that offset sideways. */}
          <span className="flex items-center justify-center -rotate-90">
            {renderIcon("ChevronRight", tokens.icon)}
          </span>
        </button>
        <span
          className={classNames(
            // grow (not flex-1): the name claims its natural width first and
            // only shares the leftovers — with flex-basis 0 the chips, which
            // are the chrome of this bar, would starve the one thing that
            // says where you are. The 9ch floor (icon included) decides who
            // loses letters
            // when the leftovers run out: the chips truncate first, and the
            // folder keeps enough of its name to be recognised.
            "flex min-w-[9ch] grow items-center gap-1.5 truncate font-semibold text-neutral-700 dark:text-neutral-200",
            tokens.name,
          )}
        >
          {headerIcon != null && renderIcon(headerIcon, tokens.icon)}
          {headerName}
        </span>
        {quickLinks?.map((link) => (
          <button
            key={link.id}
            type="button"
            disabled={!isReachable(link.id)}
            onClick={() => {
              if (!isReachable(link.id)) return;
              goTo(link.id);
            }}
            className={classNames(
              // Shrinkable by design: when the bar runs out of room it is the
              // chips that lose letters, and each chip truncates its own
              // label down to its icon and padding.
              "flex min-w-0 items-center rounded-md",
              CONTROL_REST,
              tokens.chip,
            )}
          >
            {link.icon != null && (
              <span className="flex shrink-0 items-center">
                {renderIcon(link.icon, tokens.icon)}
              </span>
            )}
            <span className="truncate">{link.label}</span>
          </button>
        ))}
      </div>
      <div
        ref={treeWrapRef}
        onFocus={() => {
          treeHadFocusRef.current = true;
        }}
        onBlur={(event) => {
          if (
            !event.currentTarget.contains(event.relatedTarget as Node | null)
          ) {
            treeHadFocusRef.current = false;
          }
        }}
      >
        <Tree
          items={currentEntry ? currentEntry.node.children ?? [] : items}
          selectionMode={selectionMode}
          selectedIds={selectedIds}
          defaultSelectedIds={defaultSelectedIds}
          onSelectionChange={onSelectionChange}
          expandedIds={expandedIds}
          defaultExpandedIds={defaultExpandedIds}
          onExpandedChange={onExpandedChange}
          onToggle={onToggle}
          filter={filter}
          tone={tone}
          size={size}
          emptyMessage={emptyMessage}
          ariaLabel={ariaLabel}
          rowClickToggles
          onActivate={handleActivate}
        />
      </div>
    </div>
  );
};

export default FileTree;
