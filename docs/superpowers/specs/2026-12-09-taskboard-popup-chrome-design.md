# TaskBoard popup chrome — the popups wear the board

Date: 2026-12-09 · Status: approved for implementation

## Problem

The card's two popups — the priority picker (`Menu`) and the links
`Popover` — render with the kit's own defaults no matter what the board
wears: a toned or glassy board dresses its cards, its wells, its headers,
but its popups stay plain. The chosen shape (with the user): **the popups
follow the TaskBoard itself** — by default each chrome knob inherits the
board's value — and each popup can be overridden at the board level
(all cards, not per card) with curated prop bundles.

## Rules

1. **API.** Two board-level props, types exported from the kit barrel:

   ```ts
   export type TaskBoardPriorityMenuProps = Pick<MenuProps,
     "variant" | "tone" | "corner" | "glassOpacity" | "vibrancy"
     | "specularMode" | "raisedSurface" | "transparency"
     | "size" | "itemTone" | "itemCorner" | "itemPadding"
     | "width" | "maxWidth" | "maxHeight" | "align" | "placement" | "washSelected">;
   export type TaskBoardLinksPopoverProps = Pick<PopoverProps,
     "variant" | "tone" | "corner" | "padding" | "transparency"
     | "glassOpacity" | "vibrancy" | "specularMode" | "raisedSurface"
     | "maxWidth" | "width" | "align" | "matchTriggerWidth" | "arrow" | "placement">;
   ```

   `TaskBoardProps.priorityMenuProps?: TaskBoardPriorityMenuProps` and
   `linksPopoverProps?: TaskBoardLinksPopoverProps`. The Picks are **chrome
   only** — `items`, `selectedKey`, `onSelect`, `trigger`, `children` stay
   out, so an override can never clobber the picker's behavior.
2. **Resolution, per knob:** `override ?? board ?? kit default`. A value set
   on the popup wins; otherwise it inherits the board's matching chrome
   (`variant`, `tone`, `corner`, the glass family `glassOpacity`/
   `vibrancy`/`specularMode`/`raisedSurface`, and — menu only — `size`, so
   the rows carry the board's density); otherwise the popup keeps the kit's
   own default (menu `outlined`/`rounded-sm`, popover `elevated`/
   `rounded-md`/arrow). A board at its defaults sets none of those, so
   **today's pixels do not move** (the standing invariant). A `plain` board
   has no chrome to lend — `plain` is a container-only variant the popups
   do not know, so following it means following nothing (both keep their
   own variants).
3. **Resolution happens once, in `TaskBoard`.** The component computes two
   plain objects and puts them on the context — `priorityMenuChrome`,
   `linksPopoverChrome` — and `TaskBoardCard` spreads them onto the
   components (`{...chrome}` before `items`/`trigger`, so behavior props
   always win). The card never learns the board's chrome values directly.
   Board `tone` flows as the raw prop (`"none"` stays `"none"`, absent stays
   absent → the popup's own default) — NOT through `boardTint`, which is the
   paint ladder, not the declared tone.
4. **`data-tone` is the observable.** Panel stamps the resolved tone on the
   surface (`Panel.tsx` `data-tone`), so the popup's tone is asserted
   through it without brittle class-name matching.
5. **Nothing else changes.** The picker vocabulary, the write-through, the
   links body, the portal guard, a11y: untouched. These props paint.

## Wiring

| File | Change |
| --- | --- |
| `react/src/components/TaskBoard/TaskBoard.tsx` | The two exported Pick types; the two props + doc comments; destructure; resolved `priorityMenuChrome`/`linksPopoverChrome` objects in the ctx memo (+ deps: the board chrome props they read). |
| `react/src/components/TaskBoard/context.ts` | `priorityMenuChrome: TaskBoardPriorityMenuProps` and `linksPopoverChrome: TaskBoardLinksPopoverProps` on the context type. |
| `react/src/components/TaskBoard/TaskBoardCard.tsx` | Destructure both; spread onto the chip's `Menu` and the links `Popover`. |
| `react/src/components/TaskBoard/index.ts` | Export the two types. |
| `react/src/components/TaskBoard/TaskBoardPopupChrome.test.tsx` | New kit suite (below). |
| `react/demo/.../taskBoardPlayground.ts` | Seven `follow`-sentinel select knobs — `menuVariant`/`menuTone`/`menuCorner`/`menuItemTone` and `popoverVariant`/`popoverTone`/`popoverCorner` (the corner knobs ship on `rounded-sm`, the rest on `follow`; `prop: null`) — allow-list + manual snippet emission of both props; decls `PRIORITY_MENU_CHROME` / `LINKS_POPOVER_CHROME` carry exactly the knobs moved off `follow`. |
| `react/demo/.../TaskBoardPlayground.tsx` | Stage builds each override object from its knobs; every knob on `follow` means no prop at all — the follow-the-board default. |
| `react/demo/.../taskBoardPreview.test.tsx` | Knob flip: `data-tone` on the opened menu panel and the popover panel. |
| `react/demo/.../taskBoardSnippet.test.ts` | Emission at knob-on, absent at default. |
| `react/demo/.../taskBoardFixture.tsx` | Two PropDoc rows after `renderCardLinks` (follow rule spelled out). |

Untouched: engine, picker mechanics, links contract, the portal guard,
lane/card chrome, i18n (no new strings).

## Tests

Kit (`TaskBoardPopupChrome.test.tsx`): a toned board paints both popups
(`data-tone="emerald"` on the opened menu surface and the popover surface);
a board `variant`/`corner`/`size` reaches the menu (rows thicken/thin) and
the popover; `priorityMenuProps={{ tone: "amber" }}` beats the board tone
while the popover keeps following; `linksPopoverProps` beats too; board at
defaults → neither popup carries a declared tone (menu/popover stay at the
kit defaults, the byte-identity claim); chrome cannot break behavior (menu
still writes through `onCardsChange` with overrides set). Demo: knob flip +
snippet. Full taskboard suites, i18n, safelist, `npm run lint`, both tsc
passes, and the served :5175 check.
