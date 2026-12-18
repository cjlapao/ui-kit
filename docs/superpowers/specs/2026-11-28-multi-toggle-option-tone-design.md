# MultiToggle — per-option `tone`: queued meaning + a tone-following pill

Date: 2026-11-28
Components: `MultiToggle` — React (`react/src/components/MultiToggle.tsx`)
**and** Vue (`vue/src/components/MultiToggle.vue`), plus the shared layer
(`common/multi-toggle.css`, `common/theme/multiToggleMotion.ts`) and the
playground engine page (`react/demo/src/kit-docs/components/multi-toggle/`).

## Problem

A permission row — *Allow / Deny / Ask* — is the canonical segmented control
where **the segments mean different things**, and the control cannot say so.
Every segment wears the group's single `tone`; the only way to tell a dangerous
segment from a safe one is the label text. The kit already has a vocabulary for
meaning-through-colour (`TrueColor`, `Pill`, `InfoRow`'s `pillTone`, the option
tones of the popup family), but MultiToggle never joined it at the *item*
level.

There is also a motion gap: the pill springs between segments, but nothing
about *what the selection means* moves with it.

## Requested behavior (agreed in the visual brainstorm)

Chosen: **Option A — queue dots + tone-following pill**, with **crossfade
during travel**.

- Each option may carry a `tone`. Every visible toned segment keeps a
  permanent colour **dot** before its label, so the row reads as a queue of
  meanings — green Allow, red Deny, amber Ask — before anyone clicks.
- When the selected option has a tone, that tone **owns the active state**:
  the pill (fill, border, shadow treatment per `indicator` mode), the active
  label ink and the focus ring all resolve through the option's tone instead
  of the group's. The group's `tone` still paints the track surface and the
  inactive/hover states.
- Each `indicator` mode keeps its identity — the tone simply swaps in for the
  group tone inside the existing token calls. No new pill vocabulary.
- The tone **crossfades while the pill travels** (colour ~250 ms ease under
  the spring's travel), not after landing, and there is no dot pop.
- Group `accentTone`, when set explicitly, still wins for the active label ink.
- Both frameworks, React and Vue.

Declined during brainstorming: tinted labels (D), neutral pill (C),
slide-then-morph motion (B), crossfade + dot pop (motion C).

## Design

### 1. API — one new field, both frameworks

```ts
export interface MultiToggleOption {
  // …existing fields unchanged
  /**
   * Semantic colour for this segment: a permanent tone dot queues what the
   * option does, and while it is the selected one the pill, the active label
   * ink and the focus ring resolve through this tone instead of the group's.
   * Ignored on separators; `hidden` / `disabled` follow their existing rules.
   */
  tone?: TrueColor;
}
```

No new public type. The dot is not separately configurable — one `tone` field
colours the whole meaning, dot included (YAGNI: no `dotTone`, no
`pillTone`, no per-option `accentTone`).

### 2. Tone resolution — one rule

Add to both components:

```
activeOptionTone = options[activeRawIndex]?.tone ?? resolvedTone
                   // (-1 or untone → group tone, exactly as today)
```

- **Pill** (`indicatorClasses`): build from `activeOptionTone` instead of
  `resolvedTone`. Each mode keeps its template — `solid` stays a raised card
  whose hairline follows the tone, `soft` the toned wash, `tonal` the deepest
  tint — and each reuses `getMultiToggleVariantTokens(activeOptionTone)`.
- **Active label ink**: `accentTone ?? accentColor ?? activeOptionTone ?? tone`
  — i.e. today's chain with the option tone inserted before the group tone.
- **Focus ring**: `getSurfaceTriggerTokens(activeOptionTone).focusRing`.
  Only the active option is tabbable (roving tabindex), so one resolution
  serves every button.
- **Track surface, hover wash, separators**: stay on the **group** tone — the
  option tone never paints the track and never tints hover.
- **Unmatched `value`** (the clamp-to-first fallback) and a **withdrawn pill**
  (selected option hidden): group tone, as today.
- **Dot**: for every *visible* option with a tone, render
  `<span data-multi-toggle-dot="<tone>" class="… <dot class>">` before the
  icon/label. Fill is the kit's shared `getTrueColorDotClass(tone)` (500 light
  / 400 dark) — no halo, matching the kit's dots elsewhere. Size joins
  `sizeTokens`: `xs → h-1.5 w-1.5`, `sm/md → h-[7px] w-[7px]`,
  `lg/xl → h-2 w-2`. A `disabled` toned option dims with its segment (the
  existing `opacity-60` covers the dot); a `hidden` one renders nothing;
  `showOnlyActiveLabel` hides labels but not dots.

`data-multi-toggle-dot` is the DOM fact the docs stage reads — parallel to
`data-multi-toggle-label`.

### 3. Motion — crossfade during travel

Tailwind class swaps *do* animate: a CSS transition animates the computed
value regardless of what changed it, so the tone crossfade needs only static
transition declarations.

- `common/multi-toggle.css` — new fill class on the indicator's inner span
  (`multi-toggle-indicator-fill`, added to the classnames list in both
  components):

  ```css
  .multi-toggle-indicator .multi-toggle-indicator-fill {
    transition: background-color 0.25s ease, border-color 0.25s ease,
                box-shadow 0.25s ease;
  }
  /* The jump contract covers colour too: a pill re-appearing must land in
     its new tone, not fade into it from the tone it died in. */
  .multi-toggle-indicator[data-mt-jump] .multi-toggle-indicator-fill {
    transition: none;
  }
  ```

  The existing `prefers-reduced-motion` block extends to kill this transition
  as well. The geometry spring (`--mt-offset` / `--mt-width`) is untouched.
- **Ink crossfade comes free**: the segment button already carries
  `transition-colors duration-150`; label and icon inherit the button's
  animated `color`, so the active ink fades with the pill at 150 ms. No new
  label class.
- `common/theme/multiToggleMotion.ts` gains no new function (colour is class
  territory; the motion style stays geometry-only).

### 4. Safelist invariance

Every class the feature paints is already in the stylesheet: the pill/border
patterns are the component's existing per-tone interpolations,
`getSurfaceTriggerTokens` and `getMultiToggleVariantTokens` are already walked
by `react/src/theme/themeSafelist.test.ts`, and `TRUE_COLOR_DOT_CLASSES` is
literal per colour in `common/theme/Theme.ts` (the scanner sees it). **No new
token getter ⇒ no safelist additions.** If implementation drifts and introduces
one, it must be collected in `themeSafelist.test.ts` like its neighbours.

### 5. Demos, docs, tests

**Playground** (`react/demo/.../multi-toggle/`):

- New fifth shape in `multiToggleFixture.ts`:
  `SHAPES.permission = "permission"` — *"Allow / Deny / Ask — a tone queue"*.
  Options: `allow → tone: "green"` icon `Check`, `deny → tone: "red"` icon
  `Blocked`, `ask → tone: "amber"` icon `Help` — all three are verified
  registry names.
- The `value` choice control is shape-gated: `multiTogglePlayground.ts` keeps
  the day→year `value` field with `when: state => shapeOf(state) !==
  SHAPES.permission` and adds a sibling field (`id: "permissionValue"`,
  `default: "ask"`, same `prop: null` pattern, `when` inverted) whose options
  are the three permission values. `valueOf` in the fixture returns the live one, and
  `reachableValues` / `optionsOf` / caption sentences follow the shape.
  The Hide/Disable switches get `when: not permission` — they key off
  day/month vocabulary.
- **Stage + caption**: the DOM read gains the queue — how many
  `[data-multi-toggle-dot]` are present and their tone list — and the
  indicator sentence reports whether the pill currently wears the active
  option's tone. `multiToggleCaption` gains the sentence: *"segments are
  queued by green / red / amber dots and the pill wears the amber of the
  chosen one"*, replacing the plain-tone sentence for this shape.
- `multiToggleSnippet.test.ts` and `multiTogglePreview.test.tsx` extended for
  the new shape (options emit carries `tone: "…"`; preview renders three dots
  with the right `data-multi-toggle-dot` values).
- `MultiTogglePage.tsx` PageHeader copy mentions the tone queue alongside the
  existing hidden-segments sentence.

**Component tests** — React (`MultiToggle.test.tsx`) and Vue
(`MultiToggle.test.ts`), mirroring existing mock styles:

1. Toned options render `[data-multi-toggle-dot]` per segment with the tone
   value; untone → no dot node.
2. Selecting a toned option: pill inner span carries the option-tone classes
   (per `indicator` mode: e.g. solid → `border-green-300`, tonal →
   `bg-green-500/15`), the active button carries the tone-derived text class
   and the tone's `focusRing`; group tone paints the track unchanged.
3. Untoned option selected on a toned row → group-tone classes (fallback, no
   regression for tone-less consumers).
4. `accentTone` set → active label ink follows `accentTone`, pill still
   follows the option tone.
5. Separator carrying a `tone` renders no dot; hidden toned option renders
   neither dot nor button.
6. Selected toned option hidden → pill withdrawn (`--mt-opacity: 0`) and the
   return frame carries `data-mt-jump` (colour jump contract).
7. Dots do not disturb the geometry maths: `fullWidth` even-segment offsets
   unchanged with a toned row; arrow/Home/End navigation still works.

## Error handling

Nothing throws: `tone` on a separator is silently ignored (documented), an
unknown value simply matches no option (existing clamp-to-first, group tone),
and a `tone` outside the `TrueColor` union is a type error at the call site.

## Files touched

| File | Change |
| --- | --- |
| `react/src/components/MultiToggle.tsx` | `tone` field, `activeOptionTone` resolution, dot span + `sizeTokens.dot` |
| `vue/src/components/MultiToggle.vue` | mirror of the above |
| `common/multi-toggle.css` | `.multi-toggle-indicator-fill` fade + jump contract + reduced-motion |
| `react/src/components/MultiToggle.test.tsx` | cases 1–7 |
| `vue/src/components/MultiToggle.test.ts` | cases 1–7 |
| `react/demo/.../multiToggleFixture.ts` | `SHAPES.permission`, `PERMISSION_OPTIONS`, stage/caption sentences |
| `react/demo/.../multiTogglePlayground.ts` | shape-gated `value` fields |
| `react/demo/.../MultiTogglePlayground.tsx` | stage DOM read of `[data-multi-toggle-dot]` |
| `react/demo/.../MultiTogglePage.tsx` | PageHeader copy |
| `react/demo/.../multiToggleSnippet.test.ts`, `multiTogglePreview.test.tsx` | new-shape coverage |

## Out of scope

Per-option hover washes, per-option `accentTone`/`indicator`, tone on the
track, non-TrueColor runtime colours, dot pop / slide-then-morph motion, a
Vue docs page (none exists today), the playground engine's
dynamic-choice machinery (worked around with `when`-gated fields instead of
generalising the schema).
