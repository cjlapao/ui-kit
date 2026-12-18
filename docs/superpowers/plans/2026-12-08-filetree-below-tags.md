# Tree/FileTree tags on a second row — implementation plan

**Spec:** [`docs/superpowers/specs/2026-12-08-filetree-below-tags-design.md`](../specs/2026-12-08-filetree-below-tags-design.md)

Rule of the whole change: **`trailing` stays the only tag array and the default
path is the untouched path.** `tagPlacement` picks where those pills wear; with
it at `"trailing"` — which is what every existing consumer gets — `renderNode`
emits today's class set, and a row with no `trailing` emits today's markup at
either placement.

**Ground rules:**

- Never break: the `trailing` group's `ml-auto shrink-0` right-alignment, the
  `TAG_TONES` map, pill `title`, `my-0.5` track, the tone wash, the focus ring,
  `opacity-50` on disabled, the click-pairing / roving-focus / checkbox
  derivation, and the two contracts the tag spec wrote — the filter reads
  labels alone, the row's `aria-label` stays the bare label.
- The stacked row gains **no tab stop**. The tree's roving tabindex owns the
  keyboard; a focusable strip in every row would fork arrow navigation.
- **No two emitted classes may fight.** `items-center`/`items-start`,
  `h-6`/`h-5` and `h-4`/`h-5` are same-property pairs: whichever Tailwind
  emits later wins, and its order is not the order I write them in. So each
  alternative is chosen *token by token*, never appended.
- **Commit by explicit pathspec only.** A concurrent session is committing
  TaskBoard work in this checkout and already swept my staged spec into
  `754dd8d6` once. `git add <paths>`, never `-A`.
- Baseline, recorded before any edit (2026-12-08, this session):
  `npx vitest run src/components/Tree.test.tsx src/components/FileTree.test.tsx
  demo/src/kit-docs/components/file-tree/fileTreeSnippet.test.ts
  demo/src/kit-docs/components/tree/treeSnippet.test.ts` → **152 passed**
  (Tree 43, FileTree 39, fileTreeSnippet 43, treeSnippet 27).

---

## Task 1 — `Tree.tsx`: the layout switch

- [x] `TREE_TAG_PLACEMENTS = ["trailing", "below"] as const` + `TreeTagPlacement`,
      the `tagPlacement?: TreeTagPlacement` prop with the spec's doc comment,
      destructured `tagPlacement = "trailing"`.
- [x] `TreeSizeTokens` gains four fields, each an **alternative** to an existing
      one rather than an addition to it, so no same-property pair is ever
      emitted together:
      | token | `sm` | `md` |
      | --- | --- | --- |
      | `row` (now carries the alignment) | `items-center h-8 gap-1.5 pr-2 text-xs` | `items-center h-9 gap-2 pr-2.5 text-sm` |
      | `rowStacked` | `items-start py-1 gap-1.5 pr-2 text-xs` | `items-start py-1.5 gap-2 pr-2.5 text-sm` |
      | `chevronBox` / `chevronBoxStacked` | `h-5 w-5` / `h-4 w-5` | `h-6 w-6` / `h-5 w-6` |
      | `checkbox` / `checkboxStacked` | `h-3.5 w-3.5 rounded-[3px]` / `… mt-px` | `h-4 w-4 rounded` / `… mt-0.5` |
      | `firstLine` (icon span + leaf spacer) | `h-4` | `h-5` |
      | `tagRow` | `mt-0.5` | `mt-1` |
      `items-center` moves out of the row's base literal into `row`: the base
      string keeps everything else, so the default path emits the same class
      set (the string's internal order moves one word; no test or browser reads
      order within a class attribute).
      The checkbox is a *drawn* box (`border`), so it cannot be stretched to
      the line's height the way the icon span can — it keeps its own size and
      gets a margin nudge instead: `(20 − 16) / 2 = 2px` at `md`,
      `(16 − 14) / 2 = 1px` at `sm`, which centres it on the name's line box.
- [x] `TagStrip`, a module-level (unexported) component — `renderNode` is a
      plain recursive function called in a loop and cannot hold hooks:
      `<span data-slot="tree-tag-strip" ref onScroll className="flex min-w-0
      items-center gap-1 overflow-x-auto [scrollbar-width:none]
      [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">` with the pills
      exactly as today (`key`, `title`, `shrink-0 whitespace-nowrap font-medium`
      + `sizeTokens.tag` + `TAG_TONES[tag.tone ?? "neutral"]`), plus the `tagRow`
      margin.
- [x] Its only state is which edges have content behind them: measure
      `scrollLeft` / `scrollWidth` / `clientWidth` on mount, on `scroll`, and on
      a `ResizeObserver` (guarded for absence; `test-setup.ts` already stubs it,
      where all three metrics read 0 ⇒ "fits" ⇒ no mask). `max <= 0` counts as
      both edges at rest.
- [x] `TAG_FADE_PX = 12` — `ScrollArea`'s 24px panel fade is twice too wide for
      an 18px pill. Mask only the edge that hides something:
      `#000 0` / `transparent 0, #000 0.75rem` on the left, `#000 100%` /
      `#000 calc(100% - 0.75rem), transparent 100%` on the right, joined into
      one `linear-gradient(to right, …)`. Neither faded ⇒ no `style` at all.
- [x] In `renderNode`: `const stacked = tagPlacement === "below" && !!node.trailing?.length`.
    Row className takes `rowStacked | row`, `chevronBoxStacked | chevronBox`,
    `checkboxStacked | checkbox` (each alternative is picked, not added).
    Then the content branch:
    - `stacked` → a `flex min-w-0 flex-1 flex-col` column holding
      `<span className="truncate">{label}</span>` and `<TagStrip …/>`, so the
      strip inherits the row's `paddingLeft` indent and starts under the name.
    - otherwise → today's `<span className="min-w-0 flex-1 truncate">` and
      today's `ml-auto` trailing group, verbatim.
    The icon span carries `firstLine` only when stacked.
- [x] Gate: `npx vitest run src/components/Tree.test.tsx` — the existing 43,
      including the "trailing tags" suite, still green untouched.

## Task 2 — `FileTree.tsx` + barrel

- [x] `tagPlacement?: TreeTagPlacement` on `FileTreeProps` (same doc, same
      default), destructured, forwarded to the inner `Tree` beside
      `tone`/`size`/`variant`. Its `rows` memo already spreads the node, so the
      tags ride the icon-decoration pass with no further work.
- [x] `react/src/components/index.ts`: add `TREE_TAG_PLACEMENTS` and
      `type TreeTagPlacement` to the `./Tree` export block, beside
      `TreeTag`/`TreeTagTone`.
- [x] Gate: `npx vitest run src/components/FileTree.test.tsx` — 37 green.

## Task 3 — Tests

- [x] `Tree.test.tsx`, describe `Tree — tag placement`:
      - `"below"` renders `[data-slot="tree-tag-strip"]` with the pills in
        order, `overflow-x-auto` and all three bar-hiding utilities on it, each
        pill keeping its tone class and `title`.
      - the strip is a sibling of the truncate span inside the label column;
        the chevron box carries `h-5` (not `h-6`) and the icon span carries
        `h-5` at `md`.
      - a tagged row carries `items-start` and `py-1.5` and **no** `h-9`; an
        untagged row still carries `h-9` and `items-center`.
      - `size="sm"` swaps in `h-4` / `py-1`.
      - default placement is unchanged — the existing suite's `ml-auto` claim
        still holds, and no strip appears.
      - filtering is unaffected by tags in either placement.
      - no mask by default (jsdom measures 0); with the metrics stubbed to
        report overflow, the right edge fades and the left does not; scrolling
        in swaps them.
- [x] `FileTree.test.tsx`: `tagPlacement="below"` reaches the rows through the
      decoration memo — strip present on a file row, `aria-label` still the
      bare label, and the row's pills keep their tones.
- [x] Gate: both files green, plus the two docs suites.

## Task 4 — Docs (parity: every control prints, every print is documented)

- [x] `fileTreePlayground.ts`: `tagPlacement` `choice` in the **rows** group
      after `variant` — `prop: "tagPlacement"`, `default: "trailing"`, options
      `trailing` ("Beside the name") / `below` ("Under the name"),
      `when: gitTagsOnOf` (a placement knob over pill-less rows prints an
      attribute that changes nothing). Joins `PLAIN` and `printedAttributes`.
- [x] `FileTreePlayground.tsx`: the `gitTags` caption line gains the sentence
      saying where the pills are and, under `below`, that the strip scrolls.
- [x] `fileTreeFixture.ts`: `tagPlacement` row in `FILE_TREE_PROPS` — the
      props-table ↔ interface test fails the page otherwise.
- [x] `examples/BelowTags.tsx`: a four-document workspace folder — `ready`
      (green) + `user:3002` (blue), `pending` (amber) + `agent:brainstormer`
      (neutral), and one row with five tags so the strip is visibly scrollable;
      narrow container (`max-w-[22rem]`) so the truncation the page exists to
      fix is visible in the default placement too. Registered in
      `FileTreePage.tsx` with `?raw` import, beside `GitStatus`.
- [x] `FileTreePage.tsx`: the `trailing` section's description says what
      decides where the pills wear; `treeFixture.ts`: `tagPlacement` row in
      `TREE_PROPS` and the `trailing` row of the `TreeItem` table reworded from
      "drawn right-aligned after the label" to name the switch.
- [x] Tree playground: **no new control** — it hands its rows no `trailing` at
      all, so the knob could only print an attribute that changes nothing.
- [x] Gate: `npx vitest run demo/src/kit-docs/components/file-tree
      demo/src/kit-docs/components/tree`.

## Task 5 — Verification

- [x] `npm --prefix react run lint` (`tsc --noEmit && eslint src`).
- [x] Full `npx vitest run` for the two component files and both docs folders,
      then the wider suite for anything that snapshots Tree rows.
- [x] The classes the strip can emit exist in the built CSS: after the demo
      build, grep the stylesheet for `[scrollbar-width:none]` (already shipped
      by `ScrollArea`, so expected) and `overflow-x-auto`; nothing new is
      generated except `py-1`/`py-1.5`/`mt-px`/`h-4`/`h-5`, all kit-standard.
- [x] `Learnings.md`: the same-property-pair lesson — an alternative layout
      must replace its token, because two emitted `align-items` (or `height`)
      utilities are settled by Tailwind's stylesheet order, not by the order
      they are written in the `classNames` call.
- [x] Commit by explicit pathspec: spec already in `754dd8d6`; this change as
      `feat(Tree,FileTree): tagPlacement — pills on a second row that scrolls`.
