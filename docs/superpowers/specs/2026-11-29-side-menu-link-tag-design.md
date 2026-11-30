# SideMenu — tone bar on link rows (`tag`)

Date: 2026-11-29
Component: `react/src/components/SideMenu.tsx`
(React only — the Vue port catches up later, as with the emoji identity and the select item)

## Problem

The group header can tag its section with a coloured vertical line
(`SideMenuItemGroup.tag`). Link rows have no counterpart: the only tone a row
carries is `color`, which paints the **active** state (fill, text, icon). An
app that wants a row to lead with a persistent tone mark — a workspace that
belongs to the amber-partitioned area, a running job — has nowhere to put it.
`icon` is taken, `badge` sits at the row end, `meta` hides in the rail.

## Requested behavior

A `tag` on a link item, rendering the same vertical bar the group header
renders, at the head of the row — plus a playground knob to try it.

## Design

### API

```ts
export interface SideMenuItemLink extends … {
  // …
  /**
   * A coloured vertical line at the head of the row — tags the entry with a
   * tone, the link's counterpart of a group header's `tag`. Independent of
   * the row's `color` (the accent); the bar marks, the accent selects.
   * Hidden in the icon rail, where the row is a centred tile.
   */
  tag?: TrueColor;
}
```

One opt-in prop; no new type. `TrueColor` keeps it inside the theme system,
and the interpolated `bg-{tag}-500` resolves because the literal classes are
already scanned from `TRUE_COLOR_DOT_CLASSES` in `common/theme/Theme.ts`.

### Rendering

Inside `renderLinkRow` — the single renderer for top-level rows and nested
children alike, so both depths get the mark for free — the bar is the
fragment's first element, before the icon slot:

```tsx
{link.tag && !contentCollapsed && (
  <span
    aria-hidden="true"
    data-sidemenu-link-tag
    className={`h-3.5 w-0.5 shrink-0 rounded-full bg-${link.tag}-500`}
  />
)}
```

Same geometry and 500-step fill as the group bar (`h-3.5 w-0.5`,
`rounded-full`); the row's own `gap-3` spaces it from the icon slot.
Decorative like the group's (`aria-hidden`): the label carries the name.
Its own `data-sidemenu-link-tag` hook distinguishes it from
`data-sidemenu-group-tag` for tests and app styling.

### Decisions

- **Independent of `color`** — `color` is the selection accent; `tag` is a
  standing mark. Coupling them (auto-bar from `color`) would repaint every
  existing menu that sets `color`, and conflate marking with selecting.
- **Hidden in the rail** — the rail centers its tile on the icon axis and
  already hides `meta`, `actions` and the expand chevron; a bar would crowd
  the 68px column and break the centring rule. Group tags are expanded-only
  too.
- **React only** — Vue has no group `tag` either; the pair ports together
  later, matching the emoji/select precedent.
- **Works at any depth** — nesting reuses `renderLinkRow`, so children carry
  the same bar after their indent, no extra plumbing.

### Playground & docs

- Playground: a "Link tag" segment (None / Blue / Amber / Violet) beside the
  existing "Group tag", gated on the Workspaces section; it tags the two
  workspace rows via `buildWorkspaceSection({ linkTag })`. The snippet
  printer is generic, so the tag flows into the copied code untouched.
- Docs: the Workspaces example tags the running `new_agents` row `amber` —
  the sibling row shows the mark is per-entry opt-in; props table gains a
  `link: tag` row after `group: tag`.

## Tests

In `SideMenu.test.tsx`, mirroring the two group-tag tests plus the rail rule:

- a link's `tag` paints `bg-{tone}-500 w-0.5` at the head of the row,
  `aria-hidden`, before the label;
- no `tag`, no line;
- collapsed to the rail, the line is gone.
