# Spec: ActivityFeed — Give the Rows Their Own Depth Step

Date: 2026-12-07
Status: approved in design (caller: "yes"); not yet implemented.
Components: shared theme (`common/theme/nestedPanel.ts`), React `ActivityFeed`, Vue `ActivityFeed` + `ActivityFeedRow`, React demo playground + docs page.

## Goal

A toned row must be able to separate from a ground of the same tint. Today it cannot: a
`SidePanel tone="neutral"` holding an `ActivityFeed variant="none" tone="none"` with
`rowTone="zinc"` renders rows that are invisible — not mis-styled, correctly painted with
classes that measure a ~2% luminance step against white.

One prop does it: `rowRaisedSurface`, the rows' own ask for the nested-panels ladder's
first depth step — the same mechanism the card's `raisedSurface` already uses, and the one
this component already applies unconditionally to sub-rows one level down.

## Problem

Three gates stack up, and the last two are why "just pass `raisedSurface`" fixes nothing.

**1. A toned `none` row paints almost nothing.** `Panel`'s `none` variant is not "no paint",
it is "the tone's whisper step" (`react/src/components/Panel.tsx:961-966`):

```ts
case "none":
  return activeFill ?? (resolvedTone === "none" ? "" : palette.subtleBg);
```

`subtleBg` is `bg-{c}-50/80 dark:bg-{c}-500/10` (`common/theme/Theme.ts:2955`). Against a
SidePanel's ground — its fill Panel is `variant="outlined"`, the documented default
(`react/src/components/SidePanel.tsx:461`), wearing the caller's `tone="neutral"`, i.e.
white — that is invisible in light mode by construction.

**2. The ladder cannot reach the row.** `nestedPanelSurface` steps only when parent and
child agree on both variant and tone (`common/theme/nestedPanel.ts:30`), and the chain here
is SidePanel(`outlined`/`neutral`) → feed card(`none`/`none`) → row(`none`/`zinc`). Nothing
matches, so `depth` stays `0` and the wash div (`react/src/components/Panel.tsx:1359-1361`)
never renders.

**3. The explicit floor is gated against exactly this case.** `raisedSurface`'s forced step
applies only inside `TINTED_VARIANTS` (`common/theme/nestedPanel.ts:10,32`) —
`simple`/`tonal`/`subtle`/`glass`/`liquid-glass`. `none` is excluded, so even a row that
asked would be a documented no-op. And in React the row never asks: the feed forwards
`raisedSurface` to its own card Panel only (`react/src/components/ActivityFeed.tsx:1050`),
never to `FeedRow` (`:1011-1021`).

**The asymmetry that settles the direction.** Sub-rows already hard-apply the ladder's
first step — `NESTED_PANEL_WASH[1]` at `react/src/components/ActivityFeed.tsx:716-722`,
"one step off whatever surface the row nestles on". The rows themselves, which sit on the
host surface directly, are the one level that cannot take it.

**Vue already wired #3, and it disagrees with React.** `vue/src/components/ActivityFeed.vue:490`
sets `rowView.raisedSurface = props.raisedSurface` and `vue/src/components/internal/ActivityFeedRow.vue:173`
hands it to the row Panel. The two kits have therefore meant different things by
`raisedSurface` all along; it stayed invisible only because gate #3 neutralised it at the
default `rowVariant="none"`.

## Decisions (from the design session)

| Question | Decision |
|---|---|
| Opt-in or automatic | **Explicit prop.** A new `rowRaisedSurface` on the feed, forwarded to each row Panel's `raisedSurface`. Rejected: auto-flooring whenever the row's tone differs from the card's — it repaints every existing feed that sets `rowTone` on a `none` card, and the wash dims row copy by 4% as a side effect nobody asked for |
| How wide does the `nestedPanel.ts` gate change reach? | **Force path only.** The auto-match rules (`parent.variant === variant && parent.tone === tone`) stay byte-for-byte, so no component that does not ask changes. Rejected: adding `none`-with-tone to `TINTED_VARIANTS` outright, which would also start auto-stepping nested toned-`none` cards across the kit |
| Does the card's `raisedSurface` imply the rows'? | **No.** Each surface answers to its own ask. In the reported case the card is `none`/`none`, where that ask is already a no-op — borrowing it would mean lifting the card to lift its rows, and would repaint the card whenever it *is* tinted |
| Vue's existing card→row wiring | **Repointed to the new prop**, as a parity fix. The only caller who sees a change is one who set the card's `raisedSurface` *and* a tinted `rowVariant`; there the rows lose a step they got by accident, from an ask about the card |
| Naming | `rowRaisedSurface`, in the `row*` family (`rowVariant` / `rowTone` / `rowCorner` / `rowHoverTone` / `rowActiveTone`). `raisedSurface` stays the Panel-level word; the row family prefixes it |
| Do the list dividers re-couple? | **No.** The `divide-y` vs `space-y-2` switch keys on `rowVariant === "none"` alone (`react/src/components/ActivityFeed.tsx:995-997`), and stays that way: toned `none` rows already paint `subtleBg` under those dividers today, so a 4% addition is not what breaks the read. The browser pass confirms it |
| Sub-rows | Untouched. They already carry `NESTED_PANEL_WASH[1]` unconditionally |
| Depth | Always the ladder's own first step, never a shade the feed picks — the kit's standing rule that a fixed shade is what made half these surfaces invisible |

## Design

### 1. API — `react/src/components/ActivityFeed.tsx`

Beside `rowVariant` / `rowTone` / `rowCorner` (`:370-408`):

```ts
/**
 * The depth step every template row's Panel takes. Forces at least the first
 * nested-panels step on each row — the fix for a toned row resting on a
 * surface of the same tint, where `rowVariant="none"` paints only the tone's
 * `subtleBg` and the row disappears. A floor, never an override: a row the
 * ladder already placed deeper keeps its step. The rows' own ask — the card's
 * `raisedSurface` stays the card's, and a feed that names neither renders
 * exactly as it does today.
 * @default false
 */
rowRaisedSurface?: boolean;
```

Threaded through `FeedRow`'s props (`:544-557`, alongside `rowVariant` / `rowTone`) and
onto the row Panel beside `variant` / `tone` / `corner` (`:628-631`):

```tsx
raisedSurface={rowRaisedSurface}
```

`FeedRow` already receives every other row-surface decision from the feed body
(`:1013-1020`); this is the fourth and it follows the same path. No hue, no class shape,
no new token — `raisedSurface` is a boolean that unlocks paint the ladder already owns.

### 2. The ladder — `common/theme/nestedPanel.ts`

One condition, on the floor only:

```ts
const tinted = TINTED_VARIANTS.includes(variant);
// A `none` panel carrying a real tone paints that tone's `subtleBg`
// (Panel.tsx:961-966), so it is a tinted surface as far as the floor is
// concerned. It can never earn the step on its own — the match below needs a
// parent wearing the same variant and tone — so the caller's ask is the only
// way in. An untoned `none` paints nothing and stays the documented no-op.
const paintable = tinted || (variant === "none" && tone !== "none");

return { variant, tone, eligible, depth: force && paintable ? Math.max(depth, 1) : depth };
```

`matches` (`:30`) is untouched, which is the whole blast-radius argument: the auto ladder
behaves as it always has everywhere in the kit, and the only new render is a card that
explicitly asked for the step and previously got nothing.

Both kits benefit from the single edit — Vue's Panel calls the same helper
(`vue/src/components/Panel.vue:298`) and renders the same wash div (`:704`).

The wash itself is the ladder's own overlay, `absolute inset-0` and `pointer-events-none`
(`react/src/components/Panel.tsx:1359-1361`, `NESTED_PANEL_WASH` at
`common/theme/nestedPanel.ts:36-41`), so both themes are covered by construction and
nothing about row layout moves.

### 3. Vue parity — `vue/src/components/ActivityFeed.vue`

`rowView` (`:487-493`) reads the new prop instead of the card's:

```ts
raisedSurface: props.rowRaisedSurface,
```

`rowRaisedSurface` joins the props block beside `rowVariant` / `rowTone` / `rowCorner`
(`:281-297`) and the defaults block (`:334-336`) as `false`. `ActivityFeedRow.vue` keeps
its existing `raisedSurface` input (`:34-38`, consumed at `:170-173`) — only its comment
changes, from "handed down from the feed's `raisedSurface`" to the feed's `rowRaisedSurface`.

This is the half the 2026-11-26 spec deferred deliberately (that spec's *Out of scope*
kept Vue behind on `hoverTone` / `activeTone`, which needed `Panel.vue` work first). This
one needs none: the row Panel already accepts `raised-surface`, so parity here is wiring,
not capability.

### 4. Playground and docs — `react/demo`

The repro has to be a click-sequence away, per Learnings.md's "a pass-through prop is only
exposed if the playground can turn the knob" (2026-11-27). In `ActivityFeedPlayground.tsx`,
Surface group, directly under the existing *Raised surface* toggle (`:429`):

- **`Raised rows`** — `ToggleRow` → `rowRaisedSurface`.
- **`Host`** — `SelectControl`, `No host` (default, today's bare preview) | `Side panel`.
- **`Side panel tone`** — `SurfaceToneControl`, default `neutral`, shown only when a host is on.

Hosted preview follows the kit's own SidePanel demos (`react/demo/src/kit-docs/components/side-panel/examples/ActionsAndPills.tsx:31`):
a `relative h-[420px] w-full overflow-hidden rounded-lg border border-neutral-200 dark:border-neutral-700`
stage, `SidePanel` open at `width={340}` with `tone` from the control, the feed as its child.
The un-hosted preview at `:486-535` keeps its current markup exactly, so no existing read moves.

The reported case is then: *Host* Side panel → *Variant* `none` → *Tone* `none` → untick
*item tone follows card* (`:412-415`) → Item tone `zinc` → rows gone; *Raised rows* decides
it. Defaults stay as they are — the playground does not ship in the broken state.

The footer paragraph (`:435-483`) gains that recipe and the reason, in the file's voice:
a toned `none` row is the tone's lightest step and a matching ground eats it; *Raised rows*
is the ladder's first step, the same one the sub-rows already wear.

Docs page: the `rowVariant / rowTone / rowCorner` row of the props table
(`ActivityFeedPage.tsx:131-137`) gains `rowRaisedSurface` in its `name`/`type`/`default`
cells and one sentence on when to reach for it — a toned row on a ground of the same tint.

### 5. Tests

**`react/src/components/Panel.nesting.test.tsx`** and **`vue/src/components/Panel.nesting.test.ts`**
(the wash readers at `:9` and `:26-54`):

1. A toned `none` with `raisedSurface` earns `bg-black/[0.04]` and `dark:bg-white/[0.04]`
   on `section > [data-nested-panel-wash]`.
2. An untoned `none` with `raisedSurface` still earns none — the existing
   "no-op outside the ladder's tinted variants" case (`:39-43`) is extended, not weakened,
   so the documented floor for `elevated` / `outlined` / bare `none` holds.
3. The floor is a `max`, never an override. The existing tonal "floors, never lowers" case
   (`:44-54`) stays green untouched — it is the proof the change did not reach the auto path.
   And a toned `none` given `raisedSurface` *inside* a toned `none` parent still lands on
   step 1 (`bg-black/[0.04]`), because `matches` (`nestedPanel.ts:30`) demands `tinted` and so
   a `none` can never earn a step on its own: an ask always yields at least one, and a future
   widening of the auto ladder cannot quietly drop it.

**`react/src/components/ActivityFeed.test.tsx`** and **`vue/src/components/ActivityFeed.test.ts`**
(on the `li > section` conventions at `ActivityFeed.test.tsx:673-691`):

4. `rowRaisedSurface` puts `:scope > [data-nested-panel-wash]` on every row section; without
   it, none.
5. **The regression guard for Vue's old wiring:** the card's `raisedSurface` on and
   `rowRaisedSurface` off puts no wash on any `li > section`. This is precisely the wiring
   §3 repoints, so it fails on `vue/` before that edit and passes after.
6. Unset-everything is byte-identical: the default feed's rows carry no wash attribute, so
   nothing that names neither prop changes.
7. `rowRaisedSurface` composes with a tinted `rowVariant` — at `rowVariant="tonal"` the rows
   still take the step, proving the boolean is not `none`-specific in the component (the
   variant-specific rule lives in the ladder and is tested there).

**Safelist:** nothing to do. `NESTED_PANEL_WASH[1]` is already in the build via the sub-rows
(`ActivityFeed.tsx:720`), and `themeSafelist.test.ts` runs unmodified as the proof.

## Out of scope

- **The auto ladder.** Nested toned-`none` cards elsewhere in the kit stay at depth 0. That
  is the coherent long-term answer, and it is a separate change with a real blast radius —
  every `Panel` consumer in the kit, ~50 components, all of them repainted. Not tonight's work.
- **Sub-rows.** Already stepped; `subRowRaisedSurface` would be a knob for a fixed default.
- **A deeper step for rows.** Depth 1 is the ladder's floor and the only one a row needs;
  a `rowDepth` knob invites the fixed-shade error the hover docs warn about.
- **Divider coupling.** `divide-y` stays keyed on `rowVariant` alone. If the browser read
  shows a lifted `none` row reading muddy against the hairline, that is the one place to
  revisit — and it needs a reason to couple, not a guess.
- **`SidePanel`'s own surface.** Its `raisedSurface` forwards to its fill Panel
  (`react/src/components/SidePanel.tsx:973`) and works as documented; the feed's rows are a
  separate surface inside it.

## Verification

1. Shared theme + both suites:
   `TMPDIR=$PWD/.tmp npx vitest run src/components/Panel.nesting.test.tsx src/components/ActivityFeed.test.tsx --coverage.enabled=false`
   in `react/`, and the two Vue equivalents in `vue/`; then each suite in full against its
   known baseline.
2. `themeSafelist.test.ts` green with the file unmodified.
3. `eslint` clean on the touched files; `react/demo` `tsc` at its pre-existing error count.
   Prettier printWidth is 100 — never run `prettier --write` over these files.
4. Browser read at this GUI's URL, both schemes, in the new hosted playground state — the
   only place the fix is actually *seen*, since jsdom cannot show a 4% wash:
   - Host Side panel, Variant `none`, Tone `none`, Item tone `zinc`: rows invisible with
     *Raised rows* off, and visibly seated on the ladder's step with it on — in light and
     in dark, where the fill is `zinc-500/10` and the wash `white/4`.
   - *Raised rows* off with the card's *Raised surface* on: the card lifts, the rows do not
     (§1's independence, and the Vue regression in the browser as well as the unit).
   - Host off, defaults untouched: the feed renders as it did before the change.
   - Item variant `tonal` with *Raised rows* on: rows step without double-stepping into mud.
5. `Learnings.md` gains a dated row for the ladder's `none`-with-tone floor: that the gate
   was `TINTED_VARIANTS`-only, why the fix sits on the force path rather than the shared
   tinted set, and that the rows and their sub-rows were asymmetric by accident.

## Result (2026-12-07)

Both suites are green with the change — `react` 15 851 tests with only the pre-existing
`accessMatrixPreview`/`dropdownButtonPreview` preview failures (they fail with
`nestedPanel.ts` reverted to `HEAD` too), `vue` 1 227 passing, `themeSafelist.test.ts` and
`styles.contract.test.ts` untouched and passing, `eslint` and `vue-tsc` clean.

The browser read ran as `.qa/activity-feed-row-raised-surface-qa.mjs`, which drives the
playground's Surface group and composites each row's painted colours in Node — Chromium
reports Tailwind v4's `oklch()`/`color(srgb …)` verbatim, so a 1×1 canvas is what turns
them into sRGB. The ratio is the row against the ground it rests on:

| Scenario (Host = Side panel, card `none`/`none`, rows `zinc`) | light | dark |
| --- | --- | --- |
| Rows as shipped — no ask | 1.035 | 1.101 |
| **Raised rows** on | **1.128** | **1.229** |
| Card's *Raised surface* on an untoned `none` card | 1.035 | 1.101 |
| Card's *Raised surface* on a `tonal`/`zinc` card, rows unasked | 1.11 (card steps, rows do not) | 1.063 |

The first row is the report: a 3.5% step is not a surface, it is a smudge. The screenshots
land beside the script in `.qa/out/row-raised-{scheme}-{scenario}.png`, and the hosted
stage is the only place any of this is visible — the un-hosted feed, defaults untouched,
renders with no overlay anywhere in it.
