# Plan — `simple` button variant

Spec: `docs/superpowers/specs/2026-12-18-button-simple-variant-design.md`
(approved 2026-12-18 before implementation).

All shared code lands in `common/theme/Theme.ts`; both kits read it through
their one-line `export *` re-exports, so no token is written twice. Verification
runs from `react/` or `vue/`:
`TMPDIR=$PWD/.tmp npx vitest run <pattern> --coverage.enabled=false`.
Never `prettier --write`. Commit only touched files by explicit pathspec.

## 1. Shared theme — `common/theme/Theme.ts`

- [x] `BUTTON_VARIANTS` (:13) gains `"simple"` after `"ghost"`; the list's
      comment records that `simple` is the resting-wash rung (ghost's hover
      fill as its rest fill) so the next reader does not "fix" the overlap.
- [x] A shade helper beside `ghostFillShades` (:772), e.g. `simpleFillShades`,
      returning `{ rest, hover, active, activeHover, ink… }` per tone: hues
      `100/200/300/300`, the five `ACHROMATIC_TONES` (:748) one rung up
      `200/300/400/400`. Light-only — dark shares one column across all 21
      tones, because the ΔE boost was measured from white (:741-744).
- [x] Four `empty()` tables (:2788-2827) and four generated rows per tone
      (:2892 / :2908 / :2932 / :2952 neighbourhoods), each variant's own
      `focus-visible:ring` trio kept like every other variant's base token:
      | state | light | dark |
      | --- | --- | --- |
      | `button` | `bg-{c}-{rest} text-{c}-800` | `dark:bg-{c}-500/10 dark:text-{c}-200` |
      | `buttonHover` | `hover:bg-{c}-{hover} hover:text-{c}-900` | `dark:hover:bg-{c}-500/20 dark:hover:text-{c}-100` |
      | `buttonActive` | `bg-{c}-{active} text-{c}-900` (achromatic `-950`) | `dark:bg-{c}-400/25 dark:text-{c}-100` |
      | `buttonActiveHover` | `hover:bg-{c}-{active} hover:text-{c}-950` | `dark:hover:bg-{c}-400/30 dark:hover:text-{c}-50` |
      No border, no ring: `simple` is fill-only, matching `ghost`'s rimless
      base and what `simple` already means on a card (:1128-1130).
- [x] `TOGGLE_VARIANTS` (:3365) gains `"simple"`; `getToggleVariantTokens`
      (:3415) gains a case returning the ladder's **active** rung —
      `peer-checked:bg-{c}-300 dark:peer-checked:bg-{c}-400/25`,
      `ring: peer-focus-visible:ring-{c}-400`, `translucent: false` (twin of
      `soft`). Distinguishable from `soft` (`-200`/`500/40`) and `ghost`
      (`500/20`/`400/25`).
- [x] `SURFACE_TO_BUTTON_VARIANTS.simple` (:1108) `"link"` → `"simple"`, with a
      comment saying the CTA of a filled card is now a filled button, and that
      `collapsibleToggleVariant` (common/components/collapsibleToggle.ts:6)
      therefore reaches the toggle rung rather than folding to `ghost`.

**Verify:** `npm --prefix react run lint` — the four `Record<ButtonVariant, …>`
types (:2621-2624) fail to compile until every table is filled for every tone.

## 2. React test coverage

- [x] `Button.test.tsx` `signatures` (:389): `simple: (c) => [`bg-${c}-100`,
      `text-${c}-800`, `hover:bg-${c}-200`]` — achromatic asserts its own
      `bg-${c}-200` rest step, so the boost is pinned, not assumed.
- [x] `Button.test.tsx` `held` (:458): `simple: c => `aria-expanded:bg-${c}-200``
      (derived from the hover token by `getButtonOpenClasses`, :3271).
- [x] Leave the no-rest-fill lists alone — `Button.test.tsx:415` and
      `Button.test.ts:392` must keep excluding `simple`; it is the variant that
      exists to have a rest fill.

**Verify:** `TMPDIR=$PWD/.tmp npx vitest run Button --coverage.enabled=false`
from `react/`.

## 3. Vue test coverage

- [x] `Button.test.ts` `signatures` (:368) gains the same entry. Its
      `Record<string, …>` typing means a missing row fails at runtime when
      `it.each(BUTTON_VARIANTS)` (:378) reaches `simple`, not at compile time —
      so this task is proven by the test running, not by `vue-tsc`.

**Verify:** `TMPDIR=$PWD/.tmp npx vitest run Button --coverage.enabled=false`
from `vue/`, then `npm --prefix vue run lint`.

## 4. Contrast gate

- [x] `react/src/theme/contrast.test.ts` local `BUTTON_VARIANTS` (:223) gains
      `"simple"` — the list deliberately excludes `glass` (translucent over
      unknown content) and now covers four states × 21 tones × both schemes for
      the new rung.

**Verify:** `TMPDIR=$PWD/.tmp npx vitest run theme/contrast --coverage.enabled=false`.
Expected worst pair per rung (measured before implementation): 6.06 / 5.30 /
5.11 / 5.00 light, 10.72 / 9.53 / 8.64 / 7.67 dark. If a rung lands under 4.5,
step the *ink* deeper, never the fill past `-300` in light — `-400` under
`-900` is 3.48:1 on rose.

## 5. Safelist

- [x] `npm --prefix react run build`, then
      `TMPDIR=$PWD/.tmp npx vitest run themeSafelist --coverage.enabled=false`
      and declare in `scripts/generate-safelist.mjs` exactly the shapes it
      names, in the Button block (:582-595). Already covered by existing
      entries: `bg-{COLOR}-{100,200,300,400}` (:99-102), `hover:bg-{COLOR}-400`
      (:161), `dark:bg-{COLOR}-400/25` (:243). Expected additions: the
      `text-{COLOR}-950` / `dark:hover:bg-{COLOR}-400/30` steps, the
      `aria-expanded:` twins of the hover rung, and the toggle's
      `peer-checked:bg-{COLOR}-300` + `dark:peer-checked:bg-{COLOR}-400/25`
      pair. Nothing speculative — an unused declaration is dead weight in the
      stylesheet.

**Verify:** the safelist test green after a rebuild (it reads `dist/index.css`,
so a stale build is a false green).

## 6. Docs

- [x] `ButtonPage.tsx:36` prop row: add `simple` to the list and say what the
      rungs paint; re-cite the `Theme:12-21` range, which the new member shifts.
- [x] `components/button/examples/Variants.tsx`: a `Simple` button next to
      `Ghost`, so the difference (wash on at rest) is visible side by side; the
      ladder itself is visible in the playground, whose options derive from
      `BUTTON_VARIANTS` (options.ts:105) and `TOGGLE_VARIANTS` (:129) — no
      playground change is needed, and `EveryVariant` demos in icon-button,
      expandable-button and dropdown-button pick the rung up for free.
- [x] `Toggle` docs need no change: `toggle/examples/Variants.tsx` maps
      `TOGGLE_VARIANTS` directly.

**Verify:** `TMPDIR=$PWD/.tmp npx vitest run kit-docs --coverage.enabled=false`
from `react/` — the snippet tests parse the vocabularies out of the theme
source (e.g. `emptyStateSnippet.test.ts:534,557`), so a docs list that drifted
from the theme fails here.

## 7. Final gates

- [x] `npm --prefix react run lint` and `npm --prefix vue run lint` clean.
- [x] `TMPDIR=$PWD/.tmp npx vitest run Button Toggle theme --coverage.enabled=false`
      green in both kits.
- [x] `git status --short` shows only the touched files; commit them by
      pathspec.

## Deviations from spec

None of the rungs moved: every shade in the approved ladder passed the AA gate
as designed (worst pairs — light 6.06 / 5.30 / 5.11 / 5.00, dark 10.72 / 9.53 /
8.64 / 7.67), so no rung was retuned during implementation. What did change
about the plan:

- **`simpleFillShades` has no `activeHover` field.** The approved table holds the
  active fill on the active-hover rung and steps the *ink* to `-950`, because a
  fourth step deeper fails AA (`-400` under `-900` measures 3.48:1 on rose). A
  `activeHover: 300` field beside `active: 300` would have been a second name for
  one number, so the helper returns `{ rest, hover, active, activeInk }` and the
  active-hover token reuses `active`.
- **The safelist gate was widened, deliberately narrowly.** It walked only
  `getButtonOpenClasses` per variant, so a template-built *resting* fill could go
  missing with nothing said. It now also walks `simple`'s four rungs and all six
  `getToggleVariantTokens` tracks — the tables this task touched. It does **not**
  walk the other variants' four tables: doing so surfaces a pre-existing gap
  unrelated to this task (below), and closing that gap means changing how
  untouched variants paint.
- **`common/safelist.css` is a committed artifact and must be regenerated.** The
  plan said "build, then run the test"; a build alone does not re-run the
  generator, so a stale `common/safelist.css` reads as a false red. The step is
  `node scripts/generate-safelist.mjs` before `npm --prefix react run build`.
  Only the five shapes the gate actually named were declared (the `aria-expanded:`
  twins of the hover rung and its ink, `dark:hover:bg-{COLOR}-400/30`,
  `dark:hover:text-{COLOR}-50`) plus the toggle's `peer-checked:bg-{COLOR}-300`.
  `hover:text-{COLOR}-950` and `aria-expanded:bg-{COLOR}-300` needed nothing —
  already reachable through existing entries.
- **Two pre-existing reds, neither caused by this work.** Both were confirmed by
  re-running them with this task's changes stashed:
  1. `themeSafelist.test.ts` fails at HEAD with three shapes —
     `dark:aria-expanded:bg-{tone}-{600,700,800}`. `DARK_SOLID_FILL_STEP`
     (8b757600) moved `solid`'s dark hover a step deeper than the generator has
     ever declared, so a `solid` button neither darkens on hover nor holds its
     paint as an open trigger in dark mode. Fixing it is two `@source inline`
     lines, but it changes the rendering of a variant this task does not own, so
     it is left as its own job.
  2. `dropdownButtonPreview.test.tsx` › "sizes the popup with a number on width"
     — `minWidth` is `160px` where the test expects `""`. Nothing to do with
     button variants.
- **`Toggle` test vocabulary**: `TOGGLE_VARIANTS lists the five Button-vocabulary
  treatments` becomes *six*, and a new case pins `simple`'s track to the button's
  active rung (`peer-checked:bg-{c}-300` / `dark:peer-checked:bg-{c}-400/25`).
  `CollapsiblePanel.test.tsx` gains the assertion the old map left untested — a
  `simple` panel's enable switch now carries `data-variant="simple"` instead of
  folding to `ghost`.
- **Vue unchanged beyond the signature table**: the Vue `Button` has no
  `aria-expanded` open-class path at all (pre-existing asymmetry), so the `held`
  map exists only in the React suite.
