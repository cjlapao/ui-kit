import React, {
  useEffect,
  useId,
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
import type { IconComponent } from "../icons/customRegistry";
import type { IconSize } from "../types/Icon";
import type { TrueColor } from "../theme/Theme";
import {
  Tree,
  type TreeItem,
  type TreeRowVariant,
  type TreeSelectionMode,
  type TreeSize,
  type TreeTagPlacement,
} from "./Tree";
import SearchBar, { type SearchBarProps } from "./SearchBar";
import { default as CustomIcon } from "./CustomIcon";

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

/** One file-type icon: a registry name, a React element, or an SVG component. */
export type FileTreeIcon = string | ReactElement | IconComponent;

export interface FileTreeProps {
  /** The whole hierarchy — the same shape `Tree` consumes. */
  items: TreeItem[];
  /** Controlled: the folder whose contents are shown. null/omitted = the top. */
  currentId?: string | null;
  /** @default undefined (uncontrolled) */
  defaultCurrentId?: string;
  /** Reports every re-root the component makes; null = at the top. */
  onCurrentChange?: (id: string | null) => void;
  /** Labeled chips right-aligned in the header; clicking re-roots to the
   *  node. Rendered disabled while `locked`. */
  quickLinks?: FileTreeQuickLink[];
  /**
   * The page's own open handler. Present ⇒ it owns double-click/Enter on
   * folders (no automatic re-root) and is the file-open callback; absent ⇒
   * double-clicking a folder enters it.
   */
  onActivate?: (node: TreeItem) => void;
  /**
   * File-type icons keyed by exact filename (`"Dockerfile"`, `".env"`),
   * extension (`".go"`, `".test.tsx"`) or `"*"` for everything else — all
   * case-insensitive, the longest extension wins. A hit replaces even the
   * icon the data carries: the map is the app's deliberate declaration.
   * Misses keep the data icon; rows with nothing fall through the built-in
   * starter map to `fileIcon`. Folders are never consulted.
   */
  fileIcons?: Record<string, FileTreeIcon>;
  /** What an unclaimed file shows. @default "File" */
  fileIcon?: FileTreeIcon;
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
  /**
   * Pins the browser to the root the page chose. Every gesture this component
   * uses to re-root is shut off: double-click/Enter no longer enters a folder
   * (`onActivate`, when supplied, still fires — only the automatic re-root
   * dies), `↑` is disabled, quick links render disabled, and the bold header
   * name no longer opens the address bar. Single-click selection and folder
   * expand/shut keep working: the tree stays browsable inside the locked
   * root. The lock follows the page, not the pointer — a controlled
   * `currentId` change still re-roots.
   * @default false
   */
  locked?: boolean;
  /** Accessible name of the header toolbar. @default "File navigation" */
  headerAriaLabel?: string;
  /** Accessible name of the up button. @default "Go up one level" */
  upLabel?: string;
  /**
   * Accessible name of the path input the header name opens into.
   * @default "Folder path"
   */
  pathLabel?: string;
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
  /**
   * Filters within the current folder — see `Tree.filter`. One axis with the
   * search bar: while the bar holds a committed term, that term is what filters,
   * and an empty bar leaves the field to this prop. A page that genuinely wants
   * both pre-prunes `items` itself.
   */
  filter?: string;
  /**
   * Puts the Search trigger at the end of the header toolbar. The reader types,
   * presses Enter, and the current folder narrows — `Tree.filter`'s own rules
   * (recursive, ancestors kept, the branches holding a hit forced open) with a
   * box to type in. The toolbar's `role="toolbar"` keeps its keyboard contract:
   * the field is a row of its own below the header, not a widget inside it.
   * @default false
   */
  showSearch?: boolean;
  /**
   * Accessible name of that trigger. FileTree names every control it renders —
   * `upLabel`, `pathLabel`, `headerAriaLabel` — and this is one more. It doubles
   * as the field's placeholder, so one phrase names both, and a page may rename
   * either through `searchProps`.
   * @default "Search this folder"
   */
  searchLabel?: string;
  /**
   * Forwarded to the embedded `SearchBar`, spread *over* the defaults FileTree
   * ships — `placeholder`, `variant`, `fillTone`, `size`, `color`, `leadingIcon`,
   * `debounceMs`, `autoSearch`, `disabled`, `loading`, `shouldClear`, `className`
   * are the page's to set. `onSearch` is withheld: it is the wire into
   * `Tree.filter`, and leaving it reachable would fork who owns the term.
   */
  searchProps?: Omit<SearchBarProps, "onSearch">;
  /**
   * What the folder shows when the term matches nothing — a different fact from
   * "this folder has no children", and the reader is entitled to be told which.
   * @default "No matches in this folder"
   */
  searchEmptyMessage?: ReactNode;
  /** Reports the term as it *commits* — Enter, or a clear. Not a keystroke tap. */
  onSearchTermChange?: (term: string) => void;
  /** @default "blue" */
  tone?: TrueColor;
  /** @default "md" */
  size?: TreeSize;
  /**
   * How a chosen row wears its tone, forwarded to the inner `Tree`: `soft`
   * is the pale wash, `solid` a full tone fill. Unchosen rows answer hover
   * with the same tone either way.
   * @default "soft"
   */
  variant?: TreeRowVariant;
  /**
   * Where each row's `TreeItem.trailing` pills wear: `"trailing"` is the
   * one-line row with the pills right-aligned after the name; `"below"` gives
   * the name the whole first line and puts the same pills on a second line
   * under it, in a strip that scrolls horizontally instead of wrapping — the
   * setting for a narrow browser whose rows carry a status *and* an owner,
   * where two pills were costing every filename its readable half. Rows with
   * no tags are untouched either way.
   * @default "trailing"
   */
  tagPlacement?: TreeTagPlacement;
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
    searchRow: "px-1 py-1.5",
  },
  md: {
    bar: "h-9 gap-2 px-1.5",
    button: "h-6 w-6",
    icon: "sm" as const,
    name: "text-sm",
    chip: "h-7 gap-1.5 px-2.5 text-xs",
    searchRow: "px-1.5 py-2",
  },
};

// The neutral, never-tone treatment the rows already follow for hover chrome.
const CONTROL_REST =
  "text-neutral-400 transition-colors hover:bg-neutral-200/60 hover:text-neutral-600 dark:text-neutral-500 dark:hover:bg-neutral-700/50 dark:hover:text-neutral-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400 dark:focus-visible:ring-neutral-500 disabled:cursor-not-allowed disabled:opacity-50";

/**
 * The same button with a filter behind it: a committed term is a fact about the
 * rows, so the control that opened the field says so. It *replaces* the resting
 * ink and wash rather than sitting beside them — two text colours in one
 * `classNames` call are settled by the stylesheet's order, not by ours.
 */
const CONTROL_FILLED =
  "bg-neutral-200/80 text-neutral-700 transition-colors hover:bg-neutral-200 hover:text-neutral-800 dark:bg-neutral-700/60 dark:text-neutral-100 dark:hover:bg-neutral-700 dark:hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400 dark:focus-visible:ring-neutral-500";

type SearchFieldProps = {
  open: boolean;
  rowId: string;
  label: string;
  tone: TrueColor;
  /** FileTree's density, which decides the field's own size. */
  size: TreeSize;
  rowClass: string;
  searchProps?: Omit<SearchBarProps, "onSearch">;
  onSearch: (term: string) => void;
  onClear: () => void;
};

/**
 * The field's row, kept mounted and `hidden` while closed the way `FilterBar`
 * keeps its own search region: unmounting a `SearchBar` drops what the reader
 * typed, and closing the field should hide it, not forget it. Mounted also means
 * the trigger's `aria-controls` names something that exists.
 *
 * A component of its own because the focus effect is a hook, and `FileTree`'s
 * render has no hook slot left to spare for a detail this small.
 */
const SearchField: React.FC<SearchFieldProps> = ({
  open,
  rowId,
  label,
  tone,
  size,
  rowClass,
  searchProps,
  onSearch,
  onClear,
}) => {
  const rowRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!open) return;
    // The same relay the address bar runs for `editingPath`: opening a field
    // puts the caret in it. `SearchBar` owns its input, so the row reaches it
    // rather than threading a ref through a component that never offered one.
    rowRef.current?.querySelector("input")?.focus();
  }, [open]);

  return (
    <div
      ref={rowRef}
      data-slot="filetree-search"
      id={rowId}
      // hidden + inert: unreachable by pointer, by caret and by tab, while the
      // text and the committed term both survive behind it.
      hidden={!open}
      inert={!open}
      className={classNames(
        "shrink-0 border-b border-neutral-200/80 dark:border-neutral-800",
        rowClass,
      )}
    >
      {/* A name the reader keeps after the first keystroke. A placeholder is a
          hint that disappears the moment it stops being needed, and `SearchBar`
          offers no input id to point a `htmlFor` at, so the label wraps the
          field and the association is implicit — the input is the label's first
          labelable descendant. `sr-only` is how `Button` names itself. */}
      <label className="block">
        <span className="sr-only">{label}</span>
        <SearchBar
          // Ours before the spread, so the page may set any of it; ours after it
          // are the two wires nothing else may hold.
          size={size === "sm" ? "xs" : "sm"}
          color={tone}
          placeholder={label}
          autoSearch={false}
          {...searchProps}
          onSearch={onSearch}
          onClear={onClear}
        />
      </label>
    </div>
  );
};

/**
 * The starter file-type opinion: extensions → existing registry names, so it
 * costs a table of strings and never a bundle of glyphs. Consulted only
 * after the data's own icon — it fills what nobody chose, it does not
 * override what somebody did.
 */
const STARTER_ICONS: Record<string, string> = {
  dockerfile: "Docker",
  ".ts": "Code",
  ".tsx": "Code",
  ".js": "Code",
  ".jsx": "Code",
  ".mjs": "Code",
  ".cjs": "Code",
  ".json": "Code",
  ".css": "Code",
  ".scss": "Code",
  ".html": "Code",
  ".py": "Code",
  ".go": "Code",
  ".rs": "Code",
  ".java": "Code",
  ".rb": "Code",
  ".php": "Code",
  ".png": "Image",
  ".jpg": "Image",
  ".jpeg": "Image",
  ".gif": "Image",
  ".svg": "Image",
  ".webp": "Image",
  ".md": "Book",
  ".mdx": "Book",
  ".zip": "Archive",
  ".tar": "Archive",
  ".gz": "Archive",
  ".tgz": "Archive",
  ".rar": "Archive",
  ".7z": "Archive",
  ".yml": "Settings",
  ".yaml": "Settings",
  ".toml": "Settings",
  ".ini": "Settings",
  ".lock": "Settings",
  ".sh": "Script",
  ".bash": "Script",
  ".ps1": "Script",
  ".bat": "Script",
};

/**
 * The map's own grammar, in order: exact filename → the longest dot-suffix
 * (so `".test.tsx"` beats `".tsx"` — suffixes are tried from the earliest
 * dot) → the `"*"` catch-all.
 */
function lookupFileIcon(
  label: string,
  map: Record<string, FileTreeIcon> | undefined,
): FileTreeIcon | undefined {
  if (!map) return undefined;
  const name = label.toLowerCase();
  const exact = map[name];
  if (exact !== undefined) return exact;
  for (let d = name.indexOf("."); d >= 0; d = name.indexOf(".", d + 1)) {
    const hit = map[name.slice(d)];
    if (hit !== undefined) return hit;
  }
  return map["*"];
}

/**
 * SVG components reach `Tree` already wearing their size: `Tree`'s element
 * branch hands icons through as-is (only names ask the renderer for a size),
 * and a naked <svg> with no width has no opinion about either. Wrapping in
 * CustomIcon is what a registry *name* would have gotten anyway.
 */
const toTreeIconValue = (
  icon: FileTreeIcon,
  size: IconSize,
): string | ReactElement =>
  typeof icon === "function"
    ? React.createElement(CustomIcon, { icon, size })
    : icon;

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
  fileIcons,
  fileIcon = "File",
  topId,
  rootLabel,
  locked = false,
  headerAriaLabel = "File navigation",
  upLabel = "Go up one level",
  pathLabel = "Folder path",
  selectionMode = "none",
  selectedIds,
  defaultSelectedIds,
  onSelectionChange,
  expandedIds,
  defaultExpandedIds,
  onExpandedChange,
  onToggle,
  filter,
  showSearch = false,
  searchLabel = "Search this folder",
  searchProps,
  searchEmptyMessage = "No matches in this folder",
  onSearchTermChange,
  tone = "blue",
  size = "md",
  variant,
  tagPlacement,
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

  // Two facts, kept apart on purpose: a *closed* field can still hold what the
  // reader typed, while a *committed* term is what narrows the rows. One piece
  // of state would have to be both, and one of them would be wrong.
  const [searchOpen, setSearchOpen] = useState(false);
  const [term, setTerm] = useState("");
  const searchRowId = `filetree-search-${useId().replace(/:/g, "")}`;

  /**
   * The one place the term moves. Enter reaches it through `SearchBar`'s own
   * submit — `autoSearch` ships off, so typing alone is not a search — and the
   * clearing reaches it through `handleSearchClear`.
   */
  const commitTerm = (next: string): void => {
    const committed = next.trim();
    if (committed === term) return;
    setTerm(committed);
    onSearchTermChange?.(committed);
  };

  const handleSearchClear = (): void => {
    // The instant the box is empty the folder is whole again — waiting for
    // another Enter over rows that are still filtered is a state nobody can
    // explain to themselves. The page's own notice runs after ours.
    commitTerm("");
    searchProps?.onClear?.();
  };

  // One axis, two hands on it: while the bar holds a committed term that is what
  // filters, and an empty bar leaves the field to the page's `filter`.
  const effectiveFilter = term ? term : filter;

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
    // The single choke point every in-component re-root runs through: up
    // button, activation, quick links and the address bar all call here, so
    // the lock is decided once. A page-driven controlled `currentId` still
    // re-roots — it never passes through this function.
    if (locked) return;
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

  // Keys are case-insensitive like the labels they meet, so the map is
  // lowercased once per identity, not once per row.
  const userIcons = useMemo(
    () =>
      fileIcons
        ? Object.fromEntries(
            Object.entries(fileIcons).map(([key, value]) => [
              key.toLowerCase(),
              value,
            ]),
          )
        : undefined,
    [fileIcons],
  );

  // The file-type layer: leaves get the icon the app declared, or the one
  // the data carried, or the starter opinion, or the plain File — in that
  // order of intent. Folders are never consulted: a name ending in ".app"
  // is still a folder. Decoration happens per render over the current
  // folder's children only, so it rides the re-root for free.
  const rows = useMemo(() => {
    const list = currentEntry ? currentEntry.node.children ?? [] : items;
    return list.map((node) => {
      if (node.children?.length) return node;
      const pick =
        lookupFileIcon(node.label, userIcons) ??
        node.icon ??
        lookupFileIcon(node.label, STARTER_ICONS) ??
        fileIcon;
      const value = toTreeIconValue(pick, tokens.icon);
      return node.icon === value ? node : { ...node, icon: value };
    });
  }, [currentEntry, items, userIcons, fileIcon]);

  // The address bar: the header name is the joined label chain, and clicking
  // it swaps in an input. Enter commits a chain that lands on a browsable
  // node at or below the ceiling; anything else shows its error and stays
  // open for a fix. Escape or blur revert — navigation only ever happens on
  // Enter, the way a rename field never commits by accident.
  const path = useMemo(() => {
    const chain = currentEntry
      ? currentEntry.ancestors
          .map((id) => index.get(id)?.node.label ?? "")
          .concat(currentEntry.node.label)
      : [];
    // The root's own word is written once, as the base — never as a segment
    // too: the filesystem's "/" node is named for the very separator the
    // path is built from, and printing it twice reads as "//home/user".
    const base = (rootLabel ?? "/").replace(/\/+$/, "") || "/";
    const visible = chain.filter(
      (label) => label.toLowerCase() !== base.toLowerCase(),
    );
    if (!visible.length) return base;
    // One separator between base and chain, whatever the base ends with.
    return base === "/" ? `/${visible.join("/")}` : `${base}/${visible.join("/")}`;
  }, [currentEntry, index, rootLabel]);

  const [editingPath, setEditingPath] = useState(false);
  const [draft, setDraft] = useState("");
  const [pathInvalid, setPathInvalid] = useState(false);
  const pathInputRef = useRef<HTMLInputElement | null>(null);
  useEffect(() => {
    if (!editingPath) return;
    const input = pathInputRef.current;
    if (!input) return;
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
  }, [editingPath]);

  /** `undefined` = invalid; `null` = the top; a string = that folder. */
  const resolvePath = (
    value: string,
  ): string | null | undefined => {
    const segments = value
      .replace(/\\/g, "/")
      .split("/")
      .filter((segment) => segment.length > 0);
    // The root's word is optional anywhere it leads: "/home/user",
    // "home/user" and "C:/home/user" (over a "/"-named root) all agree.
    const rootWord = (rootLabel ?? "/").replace(/\/+$/, "").toLowerCase();
    while (segments[0]?.toLowerCase() === rootWord) segments.shift();
    let candidates = items;
    // A single filesystem root absorbs its own separator: the "/" node at
    // the top of items is the leading slash of every path, not a step
    // somebody has to type.
    if (items.length === 1 && items[0].label === "/") {
      const root = items[0];
      if (segments.length === 0) {
        return root.children?.length && isReachable(root.id) ? root.id : null;
      }
      candidates = root.children ?? [];
    }
    let node: TreeItem | undefined;
    for (const segment of segments) {
      node = candidates.find(
        (candidate) => candidate.label.toLowerCase() === segment.toLowerCase(),
      );
      if (!node) return undefined;
      candidates = node.children ?? [];
    }
    if (!node) return null;
    // Browsable means enterable: same rule as double-click — files and
    // above-ceiling paths are not places this component can show.
    if (!node.children?.length || !isReachable(node.id)) return undefined;
    return node.id;
  };

  const commitPath = (): void => {
    const target = resolvePath(draft);
    if (target === undefined) {
      setPathInvalid(true);
      return;
    }
    setEditingPath(false);
    // A typed path is a visit: like a quick link, the traveller should land
    // on the new contents, so the focus relay is armed by hand.
    treeHadFocusRef.current = true;
    goTo(target);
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
      className={classNames("flex h-full w-full min-w-0 flex-col", className)}
      style={style}
    >
      <div
        role="toolbar"
        aria-label={headerAriaLabel}
        className={classNames(
          // select-none: the bar answers double-clicks with navigation and
          // clicks with jumps — a gesture that painted the folder name or a
          // chip label selected would be the bar misbehaving as prose.
          "shrink-0 items-center border-b border-neutral-200/80 dark:border-neutral-800",
          "flex select-none",
          tokens.bar,
        )}
      >
        <button
          type="button"
          aria-label={upLabel}
          disabled={atTop || locked}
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
        {editingPath ? (
          <input
            ref={pathInputRef}
            value={draft}
            type="text"
            aria-label={pathLabel}
            aria-invalid={pathInvalid || undefined}
            onChange={(event) => {
              setDraft(event.target.value);
              // The red ring is about *this* text; typing is already a fix
              // in progress, so it clears and lets Enter judge again.
              setPathInvalid(false);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                commitPath();
              } else if (event.key === "Escape") {
                event.preventDefault();
                setEditingPath(false);
              }
            }}
            onBlur={() => setEditingPath(false)}
            className={classNames(
              // The same grow-not-flex-1 share of the bar the name had.
              "min-w-[9ch] grow rounded-md border bg-transparent px-1.5 font-semibold text-neutral-700 outline-none dark:text-neutral-200",
              pathInvalid
                ? "border-red-500 ring-1 ring-red-500 dark:border-red-400 dark:ring-red-400"
                : "border-neutral-300 dark:border-neutral-600",
              tokens.name,
            )}
          />
        ) : (
          <button
            type="button"
            title={path}
            // Locked: the address bar opens from here and nowhere else, so
            // the button gives up the gesture, the invites (no cursor-text,
            // no hover) and the tab stop — a control that answers nothing
            // should not ask to be reached.
            aria-disabled={locked || undefined}
            tabIndex={locked ? -1 : 0}
            onClick={
              locked
                ? undefined
                : () => {
                    setDraft(path);
                    setPathInvalid(false);
                    setEditingPath(true);
                  }
            }
            className={classNames(
              // grow (not flex-1): the name claims its natural width first and
              // only shares the leftovers — with flex-basis 0 the chips, which
              // are the chrome of this bar, would starve the one thing that
              // says where you are. The 9ch floor (icon included) decides who
              // loses letters when the leftovers run out: the chips truncate
              // first, and the folder keeps enough of its name to be read.
              // The label lives in its own truncate span: a bare text node in
              // a clipped flex box overflows invisibly next time the icon
              // takes room.
              "flex min-w-[9ch] grow items-center gap-1.5 rounded-md text-left font-semibold text-neutral-700 dark:text-neutral-200",
              !locked &&
                "cursor-text hover:bg-neutral-200/60 dark:hover:bg-neutral-700/50",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400 dark:focus-visible:ring-neutral-500",
              tokens.name,
            )}
          >
            {headerIcon != null && (
              <span className="flex shrink-0 items-center">
                {renderIcon(headerIcon, tokens.icon)}
              </span>
            )}
            <span className="truncate">{headerName}</span>
          </button>
        )}
        {quickLinks?.map((link) => (
          <button
            key={link.id}
            type="button"
            disabled={locked || !isReachable(link.id)}
            onClick={() => {
              if (locked || !isReachable(link.id)) return;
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
        {showSearch && (
          // Last after the chips, on the up button's own treatment. The lock
          // does not reach it: filtering is a read, not a move — it never
          // changes where the reader is, only how much of the folder is on
          // screen. `searchProps.disabled` stays the page's lever.
          <button
            type="button"
            aria-label={searchLabel}
            aria-expanded={searchOpen}
            aria-controls={searchRowId}
            onClick={() => setSearchOpen((open) => !open)}
            className={classNames(
              "grid shrink-0 place-items-center rounded-md",
              // A live filter is not allowed to be invisible: the control that
              // opened the field wears the term.
              term ? CONTROL_FILLED : CONTROL_REST,
              tokens.button,
            )}
          >
            <span className="flex items-center justify-center">
              {renderIcon("Search", tokens.icon)}
            </span>
          </button>
        )}
      </div>
      {showSearch && (
        <SearchField
          open={searchOpen}
          rowId={searchRowId}
          label={searchLabel}
          tone={tone}
          size={size}
          rowClass={tokens.searchRow}
          searchProps={searchProps}
          onSearch={commitTerm}
          onClear={handleSearchClear}
        />
      )}
      <div
        ref={treeWrapRef}
        // The file-manager frame: the header is a fixed bar and the folder
        // is the viewport. h-full inside an auto-height parent resolves to
        // auto, so flow-placed usage — where nothing ever scrolled — is
        // untouched; inside a sized panel this is what pins the header.
        className="min-h-0 flex-1 overflow-y-auto"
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
          items={rows}
          selectionMode={selectionMode}
          selectedIds={selectedIds}
          defaultSelectedIds={defaultSelectedIds}
          onSelectionChange={onSelectionChange}
          expandedIds={expandedIds}
          defaultExpandedIds={defaultExpandedIds}
          onExpandedChange={onExpandedChange}
          onToggle={onToggle}
          filter={effectiveFilter}
          tone={tone}
          size={size}
          variant={variant}
          tagPlacement={tagPlacement}
          // Two different facts, and the reader deserves the right one: a
          // folder with nothing in it, and a folder whose contents the term
          // none of. `Tree` shows whichever it is handed only when it truly
          // rendered no rows, so they cannot be swapped.
          emptyMessage={
            term && rows.length > 0 ? searchEmptyMessage : emptyMessage
          }
          ariaLabel={ariaLabel}
          rowClickToggles
          onActivate={handleActivate}
        />
      </div>
    </div>
  );
};

export default FileTree;
