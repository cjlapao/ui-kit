# Plan — `simple` button variant

Spec: `docs/superpowers/specs/2026-12-18-button-simple-variant-design.md`
(approved 2026-12-18 before implementation).

All shared code lands in `common/theme/Theme.ts`; both kits read it through
their one-line `export *` re-exports, so no token is written twice. Verification
runs from `react/` or `vue/`:
`TMPDIR=$PWD/.tmp npx vitest run <pattern> --coverage.enabled=false`.
Never `prettier --write`. Commit only touched files by explicit pathspec.

## 1. Shared theme — `common/theme/Theme.ts`

- [ ] `BUTTON_VARIANTS` (:13) gains `"simple"` after `"ghost"`; the list's
      comment records that `simple` is the resting-wash rung (ghost's hover
      fill as its rest fill) so the next reader does not "fix" the overlap.
- [ ] A shade helper beside `ghostFillShades` (:772), e.g. `simpleFillShades`,
      returning `{ rest, hover, active, activeHover, ink… }` per tone: hues
      `100/200/300/300`, the five `ACHROMATIC_TONES` (:748) one rung up
      `200/300/400/400`. Light-only — dark shares one column across all 21
      tones, because the ΔE boost was measured from white (:741-744).
- [ ] Four `empty()` tables (:2788-2827) and four generated rows per tone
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
- [ ] `TOGGLE_VARIANTS` (:3365) gains `"simple"`; `getToggleVariantTokens`
      (:3415) gains a case returning the ladder's **active** rung —
      `peer-checked:bg-{c}-300 dark:peer-checked:bg-{c}-400/25`,
      `ring: peer-focus-visible:ring-{c}-400`, `translucent: false` (twin of
      `soft`). Distinguishable from `soft` (`-200`/`500/40`) and `ghost`
      (`500/20`/`400/25`).
- [ ] `SURFACE_TO_BUTTON_VARIANTS.simple` (:1108) `"link"` → `"simple"`, with a
      comment saying the CTA of a filled card is now a filled button, and that
      `collapsibleToggleVariant` (common/components/collapsibleToggle.ts:6)
      therefore reaches the toggle rung rather than folding to `ghost`.

**Verify:** `npm --prefix react run lint` — the four `Record<ButtonVariant, …>`
types (:2621-2624) fail to compile until every table is filled for every tone.

## 2. React test coverage

- [ ] `Button.test.tsx` `signatures` (:389): `simple: (c) => [`bg-${c}-100`,
      `text-${c}-800`, `hover:bg-${c}-200`]` — achromatic asserts its own
      `bg-${c}-200` rest step, so the boost is pinned, not assumed.
- [ ] `Button.test.tsx` `held` (:458): `simple: c => `aria-expanded:bg-${c}-200``
      (derived from the hover token by `getButtonOpenClasses`, :3271).
- [ ] Leave the no-rest-fill lists alone — `Button.test.tsx:415` and
      `Button.test.ts:392` must keep excluding `simple`; it is the variant that
      exists to have a rest fill.

**Verify:** `TMPDIR=$PWD/.tmp npx vitest run Button --coverage.enabled=false`
from `react/`.

## 3. Vue test coverage

- [ ] `Button.test.ts` `signatures` (:368) gains the same entry. Its
      `Record<string, …>` typing means a missing row fails at runtime when
      `it.each(BUTTON_VARIANTS)` (:378) reaches `simple`, not at compile time —
      so this task is proven by the test running, not by `vue-tsc`.

**Verify:** `TMPDIR=$PWD/.tmp npx vitest run Button --coverage.enabled=false`
from `vue/`, then `npm --prefix vue run lint`.

## 4. Contrast gate

- [ ] `react/src/theme/contrast.test.ts` local `BUTTON_VARIANTS` (:223) gains
      `"simple"` — the list deliberately excludes `glass` (translucent over
      unknown content) and now covers four states × 21 tones × both schemes for
      the new rung.

**Verify:** `TMPDIR=$PWD/.tmp npx vitest run theme/contrast --coverage.enabled=false`.
Expected worst pair per rung (measured before implementation): 6.06 / 5.30 /
5.11 / 5.00 light, 10.72 / 9.53 / 8.64 / 7.67 dark. If a rung lands under 4.5,
step the *ink* deeper, never the fill past `-300` in light — `-400` under
`-900` is 3.48:1 on rose.

## 5. Safelist

- [ ] `npm --prefix react run build`, then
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

- [ ] `ButtonPage.tsx:36` prop row: add `simple` to the list and say what the
      rungs paint; re-cite the `Theme:12-21` range, which the new member shifts.
- [ ] `components/button/examples/Variants.tsx`: a `Simple` button next to
      `Ghost`, so the difference (wash on at rest) is visible side by side; the
      ladder itself is visible in the playground, whose options derive from
      `BUTTON_VARIANTS` (options.ts:105) and `TOGGLE_VARIANTS` (:129) — no
      playground change is needed, and `EveryVariant` demos in icon-button,
      expandable-button and dropdown-button pick the rung up for free.
- [ ] `Toggle` docs need no change: `toggle/examples/Variants.tsx` maps
      `TOGGLE_VARIANTS` directly.

**Verify:** `TMPDIR=$PWD/.tmp npx vitest run kit-docs --coverage.enabled=false`
from `react/` — the snippet tests parse the vocabularies out of the theme
source (e.g. `emptyStateSnippet.test.ts:534,557`), so a docs list that drifted
from the theme fails here.

## 7. Final gates

- [ ] `npm --prefix react run lint` and `npm --prefix vue run lint` clean.
- [ ] `TMPDIR=$PWD/.tmp npx vitest run Button Toggle theme --coverage.enabled=false`
      green in both kits.
- [ ] `git status --short` shows only the touched files; commit them by
      pathspec.

## Deviations from spec

None yet. Any change to a rung discovered during implementation (a rung failing
the AA gate, a shape the safelist refuses) is written into this file with its
measurement, not silently absorbed.
