# FileTree root lock + trailing row tags — design

Date: 2026-12-06
Components: `react/src/components/FileTree.tsx`, `react/src/components/Tree.tsx`

## Problem

Two gaps in the `FileTree` browser:

1. There is no way to pin the browser to a folder. Double-click/Enter on a
   folder re-roots it, `↑` climbs, quick links jump, and the address bar
   navigates — every one of these can walk away from the root the page chose.
   `topId` sets a ceiling but the user is still free to roam below it.
2. Rows carry no decoration beyond icon + label. The git-panel look we are
   matching (a `modified` pill plus `+1` / `−1` counts right-aligned on the
   row) has no place to live on a `TreeItem`.

## Feature 1 — `locked` prop on `FileTree`

One boolean prop; no new id props.

- `locked?: boolean` @default `false`.
- When `true`, every gesture the component itself uses to re-root is shut off:
  - Double-click / Enter on a folder no longer enters it. If the page supplied
    `onActivate` it still fires — activation *reporting* stays the page's
    business; only the component's automatic re-root dies.
  - The `↑` button renders disabled (it already disables at top; locked forces
    it).
  - Quick-link chips render disabled.
  - Clicking the bold header name no longer opens the address bar; the field
    can never appear, so nothing can commit from it.
- Single-click selection and folder expand/shut (chevron and row click) keep
  working: the tree stays browsable *inside* the locked root.
- Single choke point: all re-roots already funnel through `goTo`; the lock is
  one check there plus the `disabled` states of the three header controls.
- The lock follows the page, not the mouse: a controlled `currentId` change
  still re-roots. The lock suppresses the tree's own gestures, not the page's
  control. `topId` keeps its ceiling meaning underneath.

## Feature 2 — `trailing` tags on `TreeItem`

- New exported type on the `Tree` module:

  ```ts
  export interface TreeTag {
    label: string;
    /** @default "neutral" */
    tone?: "green" | "red" | "amber" | "blue" | "neutral";
    /** Optional tooltip (title attribute). */
    title?: string;
  }
  ```

- `TreeItem.trailing?: TreeTag[]` renders right-aligned on the row after the
  label: a `shrink-0` pill group the truncating label pushes to the edge.
  Pills take their size from the existing `sm`/`md` row tokens.
- Tone → classes via a static map (complete class strings, like the kit's
  other tone treatments) so nothing leans on dynamic-class generation.
- Lives on `TreeItem`, so plain `Tree` gets it too and `FileTree` passes it
  through for free (its rows memo already spreads the node).
- Filter matching is unaffected: it matches labels only, never tags.

## Non-goals

- No per-tag icons, no `renderTrailing` callback (structured tags chosen).
- No Vue work: there is no Vue `FileTree`.
- No new root-id prop: the lock rides `topId` / `currentId`.

## Testing

- `Tree.test.tsx`: tags render right-aligned with their tone classes and
  `title`; a node without `trailing` renders an unchanged row; tags do not
  affect filtering.
- `FileTree.test.tsx`: locked blocks double-click and Enter re-root; `↑` and
  chips disabled; header name inert (no path field); `onActivate` still fires
  when supplied; a controlled `currentId` still moves the tree while locked;
  unlocked behaviour unchanged.
- Docs: prop entries in the `FileTree` fixture; one locked example; one
  git-status example using trailing tags.
