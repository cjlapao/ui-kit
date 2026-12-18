# IdentityPicker — mode selector becomes a real `MultiToggle`

Date: 2026-11-29
Component: `IdentityPicker` — React
(`react/src/components/IdentityPicker/IdentityPicker.tsx`), plus the kit-docs
page and playground (`react/demo/src/kit-docs/components/identity-picker/`).

## Problem

The mode selector (Emoji picker / Upload image / Monogram) is the one piece of
the card's furniture that could not be styled from outside. It is a
`Tabs variant="segmented"` with a hardcoded rail —
`rounded-xl border border-neutral-200 bg-neutral-50 p-1 dark:…` — and only its
accent was reachable (it follows the card's `tone`). The kit already owns a
segmented-control vocabulary, `MultiToggle`, whose **track** is a Panel-family
surface with `variant`, `tone` and a `background` on/off switch — and
`ActivityFeed` already has the precedent of forwarding exactly these to its
filter (`filterVariant`, `filterTone`). IdentityPicker should say the same
sentence.

## Requested behavior (agreed in brainstorm)

**Replace the `Tabs` segmented bar with a real `MultiToggle`** and expose the
three MultiToggle properties that style the track:

| Prop | Type | Default | Effect |
| --- | --- | --- | --- |
| `trackVariant` | `SurfaceVariant` (Panel family) | `"subtle"` | The track's surface — MultiToggle's own default; reads as a slice of the card |
| `trackTone` | `TrueColor` | the card's accent (today's `tone` resolution) | Track fill/hover + indicator + active ink + focus ring |
| `trackBackground` | `boolean` | `true` | `false` paints no track at all — segments float on the card |

Naming chose MultiToggle's own vocabulary ("the track is a surface") over
`tabs*` (the tabs are gone) and over `selector*`.

Accepted visual change: with the defaults the track follows the card's accent
exactly like the tiles, chips and avatar already do — instead of today's
hardcoded neutral `bg-neutral-50` rail regardless of `tone`.

## Design

### 1. Component — `IdentityPicker.tsx`

- The selector becomes:

  ```tsx
  <MultiToggle
    options={allowed.map(mode => ({ value: mode, label: labels[…] }))}
    value={mode}
    onChange={next => setMode(next as IdentityMode)}
    size={size}
    fullWidth
    disabled={locked}
    rounded="xl" // track rounded-xl + indicator rounded-lg — today's geometry
    variant={trackVariant}
    tone={trackTone ?? card accent}
    background={trackBackground}
  />
  ```

- IdentityPicker owns the mode state: `const [mode, setMode] =
  useState<IdentityMode>(first offered mode matching the value's kind, else
  allowed[0])` — the same seed the old `defaultTab` computed. Rendered only
  when more than one mode is offered, exactly as today.
- All offered panels stay mounted; the inactive ones get `hidden` +
  `aria-hidden`, mirroring what `Tabs` did internally
  (`Tabs.tsx:840-844`), so no consumer sees controls leave the document. The
  orphan `role="tabpanel"` is dropped (a `tabpanel` without a `tablist` parent
  violates axe's `aria-required-parent`).
- `Tabs` import and the old hardcoded `listClassName` rail go away.
- The `radiogroup` stays unnamed, as the old `tablist` was.

### 2. Semantics change

The selector announces as a radiogroup of radios (one tab stop, arrows walk
and wrap, Home/End jump, `aria-checked`) — MultiToggle's own keyboard model —
instead of a tablist with `aria-selected`. This is the point of the change,
and the docs page tells the truth about it.

### 3. Docs + playground

- `IdentityPickerPage.tsx`: PropsTable rows for the three props; prose,
  keyboard table and the screen-reader sample swap "Tabs' segmented bar" for
  MultiToggle's radiogroup; the intro "the kit's own Tabs, …" lists MultiToggle.
- Playground config ("The card" group): `trackVariant` (segments over the
  Panel family), `trackTone` (`HueSwatches`, auto label "Auto — the card's
  accent"), `trackBackground` (toggle, default on). Non-defaults emit into the
  snippet; the snippet test keeps every printed prop backed by a PropsTable row.
- Stage/fixture copy: "tab bar" → "segmented selector" where the tablist is
  what is meant.

### 4. Tests

- `IdentityPicker.test.tsx`: `getByRole("tab")` → `getByRole("radio")`,
  `aria-selected` → `aria-checked`, tab-order → radio-order; the distinct-tab-
  ids test becomes a radiogroup/radio test; new coverage for the three props
  (track surface class follows `trackVariant`, no-track when
  `trackBackground={false}`, tone follows the card by default).
- `identityPickerPreview.test.tsx`: `[role="tablist"]` assertions become
  `[role="radiogroup"]`.
- `identityPickerSnippet.test.ts`: printed props stay table-backed.

## Out of scope

- Forwarding the rest of MultiToggle's surface (`indicator`, `spring`,
  `gap`, per-option tones) — YAGNI until asked.
- Vue: there is no Vue IdentityPicker.
