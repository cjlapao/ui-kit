# `FileTree` — a tree that browses like a folder

Date: 2026-12-03
Component: `FileTree` (new, `react/src/components/FileTree.tsx`), with two mechanical additions to `Tree`
Status: approved in brainstorming, awaiting spec review

## The ask

`Tree` renders a hierarchy and nothing else: rows in, chevrons out, and the only
way to move around inside it is to unfold your way there. A page that wants the
file-browser experience — a header that says where you are, a way to climb one
level up, quick jumps to familiar places like the user's home folder — has to
build all of that outside the component and keep its own idea of "current
folder" in sync with the rows below it.

Add that browser as a kit component: a header strip over a tree that shows the
contents of the current folder, where **going up re-roots the tree** (file-manager
view, the model chosen over focus-reveal and pure-chrome alternatives), quick
links jump the root, and there is a configurable ceiling — the outermost folder
the tree can ever show, by default the top of the data, optionally e.g.
`/home/user`.

## The interaction contract (agreed gesture table)

| Gesture | Folder row | File/leaf row |
|---|---|---|
| Single click | select **and** open/shut it | select only |
| Double click | enter it (re-root) — *unless* the page supplied `onActivate`, which then owns the gesture and no re-root happens | fire `onActivate` if supplied; otherwise nothing beyond the normal selection callbacks |
| Chevron click | open/shut only, never selects | — |
| Enter key | same as double click | same as double click |
| Space key | select only | select only |
| Header `↑` / quick links | re-root | re-root (to whatever node they name) |

Double-click hygiene: a `dblclick` is preceded by two `click`s. The first click's
toggle is applied immediately — no 250 ms lag on plain clicks — and when a
double-click then lands on the same row inside the pairing window (~250 ms),
`Tree` re-toggles once to undo it, so "enter" does not leave the row's open
state flipped (which matters when `onActivate` overrides the re-root and the row
stays put). The pairing bookkeeping is `Tree`'s business (it owns the row's
handlers), so it lives in `Tree`.

## Where it lives — the approach that won

**A new `FileTree` component wrapping `Tree`, plus two reporting/mechanical
props on `Tree` itself.** Rejected alternatives, for the record:

- **Header props on `Tree` (`quickLinks`, `showUp`, `currentId`…)** — one import
  fewer, but `Tree` stops being "a hierarchy in, a list of rows out", its props
  table nearly doubles, and re-rooting means `Tree` slicing its own `items`
  input: the least `Tree`-like thing it could do.
- **Headless `useFileTree` + `TreeHeader`** — flexible, but three exports to
  learn and no headless precedent in the kit.

The seam: `Tree` gains **mechanics** (a row can report an activate gesture; a
row click can toggle its branch) and decides **nothing**. All file-browser
semantics — what a folder double-click *means*, where the boundary is, what the
header says — are `FileTree`'s. With both new props at their defaults, every
existing `Tree` renders and behaves byte-identically.

## `FileTree` API

```ts
interface FileTreeQuickLink {
  /** id of the node to re-root to. */
  id: string;
  label: string;
  /** Registry icon name, or a React element. */
  icon?: string | ReactElement;
}

interface FileTreeProps {
  /** The whole tree — same shape Tree takes. */
  items: TreeItem[];
  /** Controlled: the folder whose contents are shown. null/absent = the boundary. */
  currentId?: string;
  /** @default undefined (uncontrolled) */
  defaultCurrentId?: string;
  onCurrentChange?: (id: string | null) => void;
  /** Right-aligned chips; clicking re-roots to that id. */
  quickLinks?: FileTreeQuickLink[];
  /**
   * The page's own double-click/Enter handler. Present ⇒ it owns the gesture
   * on folders (no automatic re-root) and is the open callback on files.
   */
  onActivate?: (node: TreeItem) => void;
  /**
   * The outermost folder the tree may ever show. A node above it is
   * unreachable: `↑` is disabled there, a currentId above it is clamped down
   * (one-time dev warning), a quick link outside its subtree renders disabled.
   * Its own label is the bold header name at the top; its node is never a row.
   * Unset ⇒ the top of `items` is the boundary.
   */
  topId?: string;
  /** Bold header name while at the implicit top (only used when topId is unset). */
  rootLabel?: string;
  /** Accessible name for the header toolbar. @default "File navigation" */
  headerAriaLabel?: string;
  // Straight pass-throughs to the inner Tree: selectionMode, selectedIds,
  // defaultSelectedIds, onSelectionChange, expandedIds, defaultExpandedIds,
  // onExpandedChange, onToggle, filter, tone, size, emptyMessage, ariaLabel,
  // plus className/style on the wrapper.
}
```

### Header

The approved title-bar treatment, one row above the tree:

```
[ ↑ ]  **🖼 Images**                              [🏠 Home] [🗀 Content]
```

- `↑` button: re-roots to the parent of the current node from the ancestors
  map; disabled (`aria-disabled` + opacity, no-op) when the current folder *is*
  the boundary — whether that is `topId` or the implicit top.
- Bold name: the current node's label; `rootLabel` at the implicit top; `topId`'s
  label at an explicit boundary. The kit invents no default words.
- Quick links: labeled chips, right-aligned, real `<button type="button">` in
  tab order (unlike the decorative chevron), before the tree. Neutral
  `focus-visible` ring like the rows — never the tone hue, same rule the rows
  follow.
- The header is a `role="toolbar"`, named by `headerAriaLabel`
  (`"File navigation"` default, the `Breadcrumb` precedent).

## The two new `Tree` props

```ts
/** Fired by row double-click and Enter, with the node. Reporting only. @default undefined */
onActivate?: (node: TreeItem) => void;
/** A folder row's click also opens/shuts it, with double-click pairing. @default false */
rowClickToggles?: boolean;
```

- `onActivate` fires on dbl-click and Enter, in addition to the existing
  select behavior of those keys (Enter selects as today; Space never activates).
  Absent ⇒ no behavior change.
- `rowClickToggles` gates the click-toggles-branch behavior *and* the pairing
  suppression entirely: off, clicks behave exactly as today; on, a folder row's
  click selects and toggles, and a same-row second click inside ~250 ms cancels
  the pending toggle (the dbl-click path then owns the gesture).
- The chevron stays pointer-only, `aria-hidden`, `tabIndex={-1}`, unchanged.
  Keyboard users reach the header buttons by Tab; `FileTree` adds no new
  shortcuts.

## State and data flow

`FileTree` walks `items` once into an `id → { node, ancestors[] }` map
(same walk style as `collectExpandableIds`).

- **Rendered rows**: `currentId` resolves to *N* → `<Tree items={N.children ?? []}>`;
  unset/unknown → the whole `items`. The `Tree` instance is **not** keyed on
  `currentId`: its internal id-keyed expansion/selection maps survive a re-root
  because it keeps living. Selection props pass straight through, so a page can
  control them as it controls `Tree`.
- **Boundary**: `topId` resolves through the same map; `effectiveRoot =
  topId ?? implicit` — everything above it is unreachable, as enforced in the
  API contract above. Clamping applies to the *resolved value used for
  rendering*, in both modes: controlled mode never rewrites the page's prop, it
  simply never renders above the ceiling (with the one dev warning); uncontrolled
  mode also clamps the stored value. Unknown `topId` behaves like unset, plus
  one dev warning.
- **Re-root triggers**: `↑` → parent from the map (`null` at the boundary);
  quick-link click → its `id`; folder dbl-click/Enter → `node.id` *unless*
  `onActivate` supplied; `onCurrentChange` reports every change the component
  makes; controlled mode reports and defers, exactly like `Tree`'s controlled
  expansion.
- **Focus**: if the tree region held focus when the root changes, focus lands on
  the first enabled row (that is also the screen-reader path — no live region,
  same honest limitation `emptyMessage` documents); otherwise focus is untouched.
  A re-root by a header button leaves focus on the button, as any toolbar does.

## Edge cases

- Unknown ids are inert, never broken: unknown `currentId` → boundary; unknown
  quick-link id → disabled chip; quick link pointing above `topId` → disabled
  chip; quick link at the current folder → click is a no-op.
- Empty folder (or one emptied by `filter`): the inner `Tree`'s empty path
  renders `emptyMessage` — an empty folder should look like an empty region.
- `filter` composes with rooting: it filters within the current folder only,
  matching every file browser.
- `size="sm"` tightens header geometry with the rows (button/chip heights match
  the row pitch), same token style as `Tree`'s `SIZES`.

## Tests

- `FileTree.test.tsx`: header render (name / `rootLabel` / boundary label, `↑`
  disabled at boundary with and without `topId`); re-root via `↑`, quick link,
  folder dbl-click, folder Enter; `onActivate` override suppresses folder
  re-root and fires on files; quick links disabled for unknown and
  above-boundary ids; `currentId` clamping + dev warn; folds and selection
  survive a re-root; focus-to-first-row only when the tree had focus;
  `onCurrentChange` payloads including `null`.
- `Tree.test.tsx` additions: `onActivate` on Enter and dbl-click only (Space
  unchanged); `rowClickToggles` off = no behavior change, on = click toggles
  immediately and a double-click inside the pairing window leaves the fold
  exactly as it was (fake timers); chevron click
  still never selects.

## Docs

- New `file-tree` entry in the demo registry: own page with playground +
  filesystem-flavored fixture (`/` → `home` → `user` → …, honoring `topId` in a
  knob), example cards for *Browsing* (header basics), *Quick links & the
  boundary*, and *Owning double-click* (the `onActivate` override), plus the
  standard a11y sections. INVENTORY.md/audit updated per docs conventions.
- `Tree`'s page: the two new props appear in the props table (default-off,
  reported-only); `Tree`'s narrative stays "hierarchy in, rows out".

## Out of scope

- Platform-aware roots (drive letters, path separators): the data is the
  filesystem; the component never parses labels as paths.
- A new keyboard shortcut for going up (Tab to `↑` is the keyboard path).
- Drag-and-drop, renaming, context menus, per-item `onActivate` overrides
  (one prop covers today's ask; per-item would mean extending `TreeItem`, a
  bigger contract).
- Icons beyond the registry names already accepted by `TreeItem.icon` /
  `FileTreeQuickLink.icon`.
