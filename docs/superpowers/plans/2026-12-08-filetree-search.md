# Implementation plan — FileTree search

Spec: `docs/superpowers/specs/2026-12-08-filetree-search-design.md` (committed `10d2a6c7`)
Branch: `main` (`ui-kit`). Package: `react/`.

**Baseline before any edit** — `npx vitest run src/components/Tree.test.tsx
src/components/FileTree.test.tsx demo/src/kit-docs/components/file-tree
demo/src/kit-docs/components/tree`: **226 passed** (Tree 52, FileTree 41,
fileTreeSnippet 31, treeSnippet 39, treePreview 63).

## Ground rules

- **`Tree.tsx` is not touched.** Its `filter` already matches recursively, keeps
  ancestors and forces branches open; the feature proves itself by `Tree.test.tsx`
  passing untouched.
- Same-property pairs: `classNames` cannot settle a pair — Tailwind's stylesheet
  order does. A token that replaces another belongs in the *same* literal, never
  appended beside it (the `items-center` / `items-start` lesson from `tagPlacement`).
- The contract guard (`src/styles.contract.test.ts`) scans **comments** for
  `fb-`, `pill-`, `panel-`, `startup-stage-` tokens. No new prose in `react/src` may
  open a hyphenated word with one of those prefixes.
- Commit by explicit pathspec only — never `git add -A`. A concurrent session shares
  this checkout.
- Gates: each task ends with its own green run; the change ends with
  `npm --prefix react run lint`.

## Task 1 — `FileTree.tsx`: the trigger, the row, the two wires

- [x] Import `SearchBar, { type SearchBarProps }` from `./SearchBar`.
- [x] Five props on `FileTreeProps`, in the spec's order and wording, beside
      `filter`: `showSearch` (`@default false`), `searchLabel`
      (`@default "Search this folder"`), `searchProps?: Omit<SearchBarProps, "onSearch">`,
      `searchEmptyMessage?: ReactNode` (`@default "No matches in this folder"`),
      `onSearchTermChange?: (term: string) => void`.
- [x] One string token pair in `HEADER`: `searchRow: "px-1 py-1.5"` at `sm`,
      `"px-1.5 py-2"` at `md`. The border and `shrink-0` are the row's own base
      literal, shared by both densities.
- [x] State: `const [searchOpen, setSearchOpen] = useState(false)` and
      `const [term, setTerm] = useState("")`. Two pieces, not one: closing the field
      keeps the committed term filtering.
- [x] `commit(next)`: the single place the term moves. Trims, ignores a no-op,
      `setTerm`, and calls `onSearchTermChange`. Enter reaches it through
      `SearchBar`'s `onSearch`; the clear reaches it through our `onClear` with `""`.
- [x] `handleSearch` / `handleClear` — `handleClear` resets first, then calls the
      page's `searchProps.onClear`, so a page hook is chained, never replaced.
- [x] `effectiveFilter = term.trim() ? term : filter` — the one axis — reaching `Tree`
      as `filter`. `filter`'s own doc comment gains the sentence the spec wrote.
- [x] The empty-state split: `rows.length === 0` → `emptyMessage`; children exist →
      `searchEmptyMessage` while a term is committed. `Tree` renders whichever it is
      handed only when it truly rendered no rows, so they cannot be swapped.
- [x] The trigger, last in the toolbar after the chips: `tokens.button` on
      `CONTROL_REST`, `renderIcon("Search", tokens.icon)`, `aria-label={searchLabel}`,
      `aria-expanded={searchOpen}`, `aria-controls` the row's id, and a filled
      treatment while `term` is committed. `locked` does not disable it.
- [x] The row, a sibling after the toolbar div and before the tree viewport:
      `shrink-0 border-b border-neutral-200/80 dark:border-neutral-800` plus
      `tokens.searchRow`, `hidden` and `inert` while closed — mounted always, so
      `aria-controls` resolves and a typed draft outlives a close.
- [x] The field, a module-level `SearchField` component (the `TagStrip` shape — the
      hooks cannot live in the render body's recursion-free path and the row deserves
      its own name): takes `open`, `inputId`, the page's `searchProps`, `tone`,
      `size`, `label`, `onSearch`, `onClear`; focuses its input when `open` flips
      true, the same effect shape `editingPath` uses.
- [x] Defaults set *before* the spread, the page's after:
      `size={size === "sm" ? "xs" : "sm"}`, `color={tone}`, `placeholder={searchLabel}`,
      `autoSearch={false}`, `{...searchProps}`, then `onSearch`/`onClear` from us.
- [x] Gate: `npx vitest run src/components/FileTree.test.tsx` — the existing 41
      green, `npx tsc --noEmit` clean.

## Task 2 — Tests: `FileTree.test.tsx`, describe `FileTree — search`

The spec's fourteen, in that order — no trigger unless `showSearch`; the accessible
name and `aria-expanded`; `aria-controls` resolving while the row is `hidden` +
`inert`; opening focuses the input; typing alone changes nothing; Enter filters and
forces a closed subfolder open; ✕ and Escape restore at once; the page's `filter`
answers only while the bar is empty; the term survives a re-root; closing keeps the
draft *and* the filter; the two empty messages each stay out of the other's way;
`searchProps` overrides (`placeholder`, `size`, `variant`, `autoSearch: true`);
`locked` leaves it live; `onSearchTermChange` on commit only; the trigger's filled
state on the committed term only.

jsdom notes: with `autoSearch` off there is no timer to flush — Enter is
synchronous; `fireEvent.keyDown(input, { key: "Enter" })`. The row's `hidden` state
is asserted on the wrapper's `hidden` property, not a class.

- [x] Gate: `npx vitest run src/components/Tree.test.tsx src/components/FileTree.test.tsx`
      green — Tree's 52 untouched is the proof the tree needed nothing.

## Task 3 — Docs parity

- [x] `fileTreeFixture.ts`: a `FILE_TREE_PROPS` row for each of the five — the table
      test compares it against `FileTreeProps` key by key. `filter`'s description
      gains the one-axis sentence.
- [x] `fileTreePlayground.ts`: a `switch` for `showSearch` in **header**; text
      controls for `searchLabel` and `searchEmptyMessage` in **words**, both gated on
      `showSearch` — a control whose field is off screen would print an attribute
      that changes nothing. Each ships at the value the component ships. No control
      for `searchProps` or `onSearchTermChange`, and neither enters
      `printedAttributes()`.
- [x] `FileTreePlayground.tsx`: the caption says what the reader is about to do —
      Enter commits, clearing releases — and names where the trigger sits.
- [x] `examples/FindInFolder.tsx`: a folder where the term is the story — a
      `fillTone` field, a custom `searchEmptyMessage`, and a live count read from
      `onSearchTermChange`. Registered in `FileTreePage.tsx` with its `?raw` import
      beside the others.
- [x] `FileTreePage.tsx`: the header section's description says where the trigger
      lives and why the field is not in the toolbar.
- [x] Gate: `npx vitest run demo/src/kit-docs/components/file-tree
      demo/src/kit-docs/components/tree`.

## Task 4 — Verification

- [x] `npm --prefix react run lint`.
- [x] The five files above green; nothing else in the kit imports `FileTree`, so the
      package run is a sanity check, not a hunt.
- [x] `Learnings.md`: only if a lesson survives the change — the candidate is
      "`autoSearch: false` deletes the only wire that fired while typing, so
      `onClear` becomes the component's to own", which is a `SearchBar` embedding
      lesson, not a FileTree one. Judge it when it is written, not before.
- [x] Commit by explicit pathspec: `FileTree.tsx`, `FileTree.test.tsx`, the four docs
      files, the new example, the plan, and `Learnings.md` if it earned an entry.
      Message: `feat(FileTree): search — a field on its own row, Enter commits`.

## What differed from the plan once it was built

- **The field got a real accessible name.** The spec listed an input label beyond
  the placeholder as out of scope, following `FilterBar`. Building the tests
  settled it: `computeAccessibleName` on a placeholder-only input returns `""`,
  so `getByRole("textbox", { name: … })` found nothing and the field would have
  been announced nameless. The row now wraps the `SearchBar` in a `<label>` with
  an `sr-only` span — implicit association, no `SearchBar` change, no new prop.
  `FilterBar` still has the gap; it is now a one-line fix there.
- **The re-root test asserts the ancestor rule, not the intuition.** The first
  draft expected `user` to disappear after re-rooting under a term that matched
  something *inside* it; `Tree` keeps the ancestors of a hit, so the row is
  meant to stay. The surviving assertion is that the hit surfaces through the
  closed branch, and vanishes again when the term is cleared.
- **`data-slot="filetree-search"`** on the row, the kit's own convention for a
  testable region and the handle the playground caption reads.
- `npm run audit` in the demo regenerates `INVENTORY.md`, whose diff also carried
  the concurrent TaskBoard work; left uncommitted and reverted, the same call the
  `tagPlacement` commit made.
