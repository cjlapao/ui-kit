# Panel — kebab menu button in the title row, backed by `Menu`

**Date:** 2026-12-12
**Status:** approved by caller in session
**Component:** `Panel` (React only — `Menu` has no Vue counterpart; porting it is a separate project)

## Summary

One new prop, `menu?: PanelMenu`, makes the Panel render its own kebab button — `IconButton`
with `icon="DotsVertical"`, ghost, `sm` — in the top-right corner of the card, sharing the
title row. Clicking it opens the kit's `Menu` component as a popup (`MenuPopup`, portal,
viewport-aware flip/clamp, typeahead, tiered submenus — all reused unchanged). The popup
speaks the Panel's own vocabulary because `MenuProps` already `Pick`s `variant | tone | corner
| padding | glassOpacity | transparency | vibrancy | specularMode | raisedSurface` from
`PanelProps`; those, plus the row/sizing knobs (`size`, `itemTone`, `itemPadding`,
`itemCorner`) and behaviour passthroughs, are what the prop exposes — "the usual", spelled the
same way `MenuButton` spells its `menu*` family, just grouped under one object.

## Decisions (from brainstorming)

| Question | Decision |
| --- | --- |
| Frameworks | React only — `Menu` exists only in `react/src`; Vue has no `Menu` at all |
| API shape | Single `menu?: PanelMenu` object (not flat `menu*` props, not a bare slot) |
| Trigger | Fixed `IconButton icon="DotsVertical" variant="ghost" size="sm"` (the SplitView kebab), with a `triggerProps` escape hatch — no configurable-trigger surface |
| Popup engine | The `Menu` component itself (not legacy `DropdownMenu`), via its existing trigger-clone popup mode |
| Default hang | `placement="bottom"`, `align="end"` — `MenuPopup` already spells "right-anchored kebab menus stay flush right" (`align: "end"`) |
| Label | Kit i18n: new `kit.panel.moreOptions` ("More options") in all five built-ins, mirroring `kit.splitview.moreOptions` |
| Demo scope | Playground knobs + PanelPage example (the kit's every-prop-has-a-knob convention) |
| Badge + title together | Kebab hangs off the **title** line; the badge row stays above it, full width |

## Public API

```tsx
// react/src/components/Panel.tsx
export interface PanelMenu extends Omit<MenuProps, "items"> {
  /** Rows for the popup; an empty/absent list still renders the kebab (empty menu). */
  items?: MenuItem[];
  /** Tooltip + aria-label of the kebab. @default kit i18n kit.panel.moreOptions */
  triggerLabel?: string;
  /** Escape hatch onto the kebab IconButton — className, iconColor, disabled, … */
  triggerProps?: Partial<IconButtonProps>;
}

// PanelProps gains one member:
//   menu?: PanelMenu;
```

Everything else comes from `MenuProps` by `Omit`-and-spread, and nothing is re-typed:

- **Surface:** `variant` (`"outlined"` — Menu's own default), `tone` (`"none"`), `padding`
  (menu inset scale, `"xs"`), `corner` (`"rounded-sm"`), `glassOpacity`, `transparency`,
  `vibrancy`, `specularMode`, `raisedSurface` — the Panel→Menu `Pick` in `Menu/types.ts:50`.
- **Rows:** `size` (`ControlSize`, menu row scale; `Menu` itself rests at `"md"`, but the
  kebab supplies `"xs"` under the spread — a corner menu answers to a header's scale),
  `itemTone`, `itemPadding`, `itemCorner`, `washSelected`.
- **Behaviour:** `onSelect`, `selectedKey`, `closeOnSelect`, `submenuMode`, `renderItem`,
  controlled `open`/`defaultOpen`/`onOpenChange`, `expandedKeys`/`defaultExpandedKeys`/
  `onExpandedKeysChange`.
- **Popup geometry:** `placement` (`"bottom"`), `align` (`"end"`), `width`, `maxWidth`,
  `maxHeight`.
- **Slots:** `header`, `footer`, `className`, `style`, `aria-label`.

`PanelMenu` is exported from `Panel.tsx` and re-exported in `react/src/components/index.ts`
next to `type PanelAction` (:536-550). `MenuItem`/`MenuProps` already ship from the barrel via
the Menu exports — no new type surface beyond `PanelMenu` itself.

Defaults on the kebab trigger: `variant="ghost"`, `size="sm"`, `icon="DotsVertical"`;
Defaults on the popup, written before the caller's spread so each stays a default and not a
policy: `placement="bottom"`, `align="end"`, `size="xs"`.
`aria-haspopup`/`aria-expanded`/`aria-controls` are written by `Menu`'s trigger clone — Panel
never hand-rolls disclosure. While the popup is open `Menu` stamps `data-menu-open` on the
trigger; `IconButton`'s tooltip follows it the same way `MenuButton`'s does (tooltip suppressed
while open — no prop to remember).

## Layout — the title row

The kebab is **chrome, not body content**: it lives beside the header stack, never inside
`bodyRef`, so the clickable-card a11y warning (`Panel.tsx:825-837`, body-scoped) cannot fire on
it, and the card's click guard `isClickOwnedByDescendant` (`Panel.tsx:795-804`) already swallows
a kebab click on a clickable card.

Three render cases, in priority order:

1. **`menu` + `title`** — the title wrapper (`Panel.tsx:1149`, `{title && <div className="space-y-2">…}`)
   becomes `flex items-start justify-between gap-3`: title node in `min-w-0 flex-1`, kebab
   `shrink-0`. The title keeps `leading-7` (28 px) and the `sm` icon button lines up on the same
   visual row.
2. **`menu` + header content but no title** (badge/subtitle/description only) — the whole
   `headerSection` (the `space-y-3` block at `:1145-1153`) becomes
   `flex items-start justify-between gap-3` with the stacked block in the `flex-1 min-w-0`
   column and the kebab pinned top-right.
3. **`menu` with no header content at all** — a standalone `flex justify-end` row renders the
   kebab, so it still occupies the top-right corner.

The kebab sits above the `overflow-auto` body (`Panel.tsx:1173-1184` never scrolls the header),
and the `space-y-3` header rhythm is untouched in case 1 — only the title row's own wrapper
gains flex.

## States & wiring

- **Disclosure** — `Menu` in popup mode: `<Menu trigger={<IconButton …/>} popup … />` fed from
  `menu`. Outside-dismiss, Escape, arrow-key open (`ArrowDown`/`ArrowUp`), typeahead, tiered vs
  inline submenus and selection checks all come from `Menu` unchanged.
- **`disabled` Panel** → kebab renders `disabled` (and stops opening the menu). The disabled
  veil already dims it with everything else under it.
- **`loading` + `loaderType="skeleton"`** → no kebab: the skeleton replaces the whole content
  section, header included, exactly as it already replaces title/badge bars.
- **`loading` + spinner loader** → header (and kebab) render; the `Loader` overlay covers them
  like it covers the footer `actions` — unchanged behaviour.
- **Overlay-media panels** (`mediaPlacement="overlay"`) → the ghost kebab inherits the section's
  `text-white` through `currentColor`; special cases take `triggerProps.iconColor` — documented,
  not automated.
- **Panel keeps zero disclosure state.** Controlled `open`/`onOpenChange` pass straight through
  to `Menu`; uncontrolled stays `Menu`'s own `defaultOpen`/internal state.

## i18n

`common/i18n/builtIn/{en,es,fr,de,pt}.ts` gain a `panel: { moreOptions: … }` namespace (there is
`inlinepanel`/`pagedpanel`/`tagpanel`/`sidepanel` — no `panel` yet; `catalog-consistency.test.ts`
guards the five-locale parity):

| locale | value |
| --- | --- |
| en | `More options` |
| es | `Más opciones` |
| fr | `Plus d'options` |
| de | `Weitere Optionen` |
| pt | `Mais opções` |

`Panel` imports `useKitT` from `../i18n` (the SplitView precedent, `SplitView.tsx:24`) and uses
`triggerLabel ?? t("kit.panel.moreOptions")` for both `tooltip` and `aria-label`.

## Tests

New `describe("Panel — kebab menu")` in `react/src/components/Panel.test.tsx`:

1. no `menu` prop → no kebab button in the header;
2. `menu={{ items }}` → kebab button with `aria-haspopup="menu"`, `aria-expanded="false"`, and
   the i18n `More options` accessible name — assert the English default directly; `useKitT`
   resolves to the built-in engine without a provider and never warns
   (`I18nContext.tsx:119-135`);
3. click → popup rows appear (portal lands in `document.body`, queried like `Menu.test.tsx`
   does); `Escape` and outside-`pointerdown` close it;
4. row click fires `onSelect` with the item;
5. kebab click does **not** fire the card's `onClick` (clickable card, spy assertion);
6. `disabled` Panel → kebab `disabled`, click keeps the menu shut;
7. no `title` → kebab still renders, right-aligned;
8. `loading` + skeleton → no kebab; `loading` + spinner → kebab present;
9. `triggerProps` wins: `className`/`aria-label` overrides land on the button;
10. `menu={{ variant: "elevated", tone: "blue", padding: "sm" }}` → the popup surface `Panel`
    reports `data-variant="elevated"` / `data-tone="blue"` and carries the menu padding class;
11. controlled `open` → `aria-expanded="true"` and rows visible without clicking.

## Demo & docs

- **Playground** (`react/demo/src/kit-docs/components/panel/panelPlayground.ts`): new `menu`
  group — `showMenu` toggle plus `menuVariant` (select, `surfaceVariantOptions`), `menuTone`
  (`HueLever`), `menuSize` (choice `xs…xl`), `menuPadding` (choice `none…xl`), `menuCorner`
  (select, `panelCornerOptions`); each emits a real snippet line into a single
  `menu={{ … }}` attribute (`panelStage.tsx` grows a `menuFor(state)` that builds the example
  `MenuItem[]` + config, printed verbatim by the Code view). `panelSnippet.test.ts` extended to
  cover the new lines' emit/round-trip.
- **PanelPage**: one `KebabMenu` example section (example file + `?raw` import, following the
  `AccentBar`/`Clickable` pattern) showing three panels — a populated menu with a separator and
  a danger row, a tinted `tone="amber"` + `variant="tonal"` menu, and a disabled panel; plus the
  `menu?: PanelMenu` row in the PropsTable and a paragraph in the A11y section on the kebab's
  disclosure semantics (Menu writes `aria-haspopup`/`aria-expanded`/`aria-controls`, the popup
  is `role="menu"`).

## Out of scope

- Vue (no `Menu` component to wire to).
- Configurable trigger icon/appearance beyond the `triggerProps` escape hatch.
- Menu bar / multiple header buttons — one kebab, the `actions` row keeps serving button sets.
- Reordering `actions` into the header: the footer action row stays exactly as it is.

## Files touched

| File | Change |
| --- | --- |
| `react/src/components/Panel.tsx` | `PanelMenu` type, `menu` prop, kebab + title-row flex |
| `react/src/components/Panel.test.tsx` | kebab-menu suite (11 cases above) |
| `react/src/components/index.ts` | export `type PanelMenu` |
| `common/i18n/builtIn/en|es|fr|de|pt.ts` | `kit.panel.moreOptions` |
| `react/demo/src/kit-docs/components/panel/panelPlayground.ts` | `menu` group + fields |
| `react/demo/src/kit-docs/components/panel/panelStage.tsx` | `menuFor(state)` + example items |
| `react/demo/src/kit-docs/components/panel/panelSnippet.test.ts` | menu snippet coverage |
| `react/demo/src/kit-docs/components/panel/PanelPage.tsx` + `examples/KebabMenu.tsx` | example + props row |
