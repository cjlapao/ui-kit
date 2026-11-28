# MultiToggle per-option tone — implementation plan

**Spec:** [`docs/superpowers/specs/2026-11-28-multi-toggle-option-tone-design.md`](../specs/2026-11-28-multi-toggle-option-tone-design.md)

Rule of the whole change: **one resolution, `activeOptionTone`, decides the
active state** — pill, active ink and focus ring resolve through the selected
option's tone (falling back to the group tone), while the track surface, hover
and everything untone-bearing stay on the group tone. The queue is a `TrueColor`
dot from the kit's shared `getTrueColorDotClass`, never a new colour system.
The crossfade is plain CSS: Tailwind class swaps animate because the computed
values transition under a static `transition` declaration.

**Ground rules:**

- Never break: an options array **without any `tone`** must render byte-identical
  output to today (no dot node, same classes, same geometry). The existing
  37 React / N Vue playground-free behaviours, separators, hidden/disabled
  semantics, the jump contract and `--mt-*` spring motion all stay.
- React and Vue move together — the Vue file mirrors the React decisions;
  shared paint/motion vocabulary stays in `common/` (`multi-toggle.css`,
  `Theme.ts` records). No new public type beyond `MultiToggleOption.tone`.
- The dot's `data-multi-toggle-dot` is the DOM fact the docs stage reads —
  parallel to `data-multi-toggle-label`.
- The colour fade must respect the **jump**: while `data-mt-jump` is on the
  indicator, the fill must not crossfade either (a pill re-appearing lands in
  its tone, it does not fade into it from the tone it died in).
- `prefers-reduced-motion` kills the colour fade exactly as it kills the
  geometry spring today.
- No safelist drift: every class painted (pill interpolations, `activeText`,
  `focusRing`, dot classes) already exists in the generated sheet. If any new
  getter appears, walk it in `themeSafelist.test.ts`.
- Only commit files this plan touches, by explicit pathspec — the working tree
  has unrelated uncommitted work.
- Harness note: `TMPDIR` points at a sandbox-denied dir; every vitest run in
  this session needs `TMPDIR=<workspace>/.tmp`. And the demo's tests run from
  the **`react/` root** (`react/vitest.config.ts` owns the jsdom environment;
  `react/demo` has no test config of its own).
- Baseline (2026-11-28, this session): React `MultiToggle.test.tsx` **37/37**,
  React `themeSafelist.test.ts` **2/2**, Vue `MultiToggle.test.ts` **28/28**,
  demo `kit-docs/components/multi-toggle` (from `react/`) **71/71**.

---

## Task 1 — Shared CSS layer (`common/multi-toggle.css`)

- [x] `.multi-toggle-indicator .multi-toggle-indicator-fill` gets
      `transition: background-color .25s ease, border-color .25s ease,
      box-shadow .25s ease;` — the colour crossfade under the spring's travel.
- [x] The jump contract extends to colour:
      `.multi-toggle-indicator[data-mt-jump] .multi-toggle-indicator-fill
      { transition: none; }`.
- [x] The existing `prefers-reduced-motion` block gains the fill selector.
- [x] Gate: both frameworks still green (class not yet applied — dead CSS,
      harmless).

## Task 2 — React component (`react/src/components/MultiToggle.tsx`)

- [x] `MultiToggleOption.tone?: TrueColor` with the spec's doc comment;
      `sizeTokens` gains a `dot` entry (`xs h-1.5 w-1.5`, `sm|md h-[7px]
      w-[7px]`, `lg|xl h-2 w-2`).
- [x] One resolution after `resolvedAccent`:
      `const activeOptionTone = activeRawIndex >= 0 && options[activeRawIndex].tone
      ? options[activeRawIndex].tone : resolvedTone;`
      then `indicatorClasses` builds from `activeOptionTone`,
      `trigger = getSurfaceTriggerTokens(activeOptionTone)`, and
      `resolvedAccent = accentTone ?? accentColor ?? activeOptionTone`
      (explicit accent still wins for ink; track/hover keep `resolvedTone`).
- [x] Dot node inside the segment (before the icon) and inside the
      `shouldLockToMaxWidth` measuring layer (so `max` widths include it):
      `<span data-multi-toggle-dot={option.tone} className={classNames(
      "block shrink-0 rounded-full", sizeStyles.dot,
      getTrueColorDotClass(option.tone))} />`, only when `option.tone`.
- [x] Indicator inner span gains `multi-toggle-indicator-fill`.
- [x] Gate: existing 37 tests still green, untouched cases produce identical
      markup (tone-less options ⇒ no dot, group tone everywhere).

## Task 3 — Vue component (`vue/src/components/MultiToggle.vue`)

- [x] Mirror Task 2: `tone` on the interface, `activeOptionTone` computed,
      `indicatorClasses`/`trigger`/`resolvedAccent` from it, dot spans in both
      `v-for`s (button + measuring layer), fill class on the indicator span.

## Task 4 — Tests (both frameworks)

- [x] React `MultiToggle.test.tsx` + Vue `MultiToggle.test.ts`, a
      `describe("option tones", …)` block with spec cases 1–7:
      1. dot per toned option with `data-multi-toggle-dot`; none without;
      2. selected toned option → pill carries the option-tone classes per
         `indicator` mode, active button carries tone ink + focus ring, track
         unchanged on group tone;
      3. untoned selection on a toned row → group-tone pill (fallback);
      4. `accentTone` wins for ink, option tone still paints the pill;
      5. separator `tone` renders no dot; hidden toned option renders
         neither dot nor button;
      6. hidden selection → `--mt-opacity: 0` + return frame carries
         `data-mt-jump` (colour jump contract);
      7. dots do not disturb geometry: `fullWidth` even-segment offsets and
         arrow/Home/End navigation unchanged with a toned row.
- [x] Gate: React and Vue suites green.

## Task 5 — Playground engine page (`react/demo/.../multi-toggle/`)

- [x] `multiToggleFixture.ts`: `SHAPES.permission`, `PERMISSION_LABELS`
      (allow→Allow, deny→Deny, ask→Ask), `PERMISSION_ICONS` (`Check`/
      `Blocked`/`Help`), `PERMISSION_TONES` (green/red/amber),
      `PERMISSION_DEFAULT_VALUE = "ask"`; `optionsOf` returns the three toned
      options for the shape; `valueOf`/`reachableValues` follow the shape's
      vocabulary; caption gains the queue sentence and the selection/track
      sentences use permission labels.
- [x] `multiTogglePlayground.ts`: `value` gains `when: not permission`, a
      sibling `permissionValue` choice field (`default: "ask"`, `when`
      inverted, `prop: null`), `hideQuarter`/`disableMonth` gain
      `when: not permission`; `optionLiteral` prints `tone: "…"`.
- [x] `MultiTogglePlayground.tsx` stage: read `[data-multi-toggle-dot]` into
      the indicator/labels report ("the queue reads green, red, amber") and
      report whether the pill currently wears the active option's tone;
      `onChange` keeps writing `value` (permission shape writes
      `permissionValue` via the same ref — stage picks the live key).
- [x] `MultiTogglePage.tsx`: PageHeader copy mentions the tone queue.
- [x] Gate: demo snippet + preview suites green.

## Task 6 — Demo test coverage

- [x] `multiToggleSnippet.test.ts`: permission shape prints
      `tone: "green"|"red"|"amber"` in the options literal and
      `useState("ask")` by default.
- [x] `multiTogglePreview.test.tsx`: mounting the permission stage shows three
      radios with `data-multi-toggle-dot` green/red/amber, and the pill's
      classes follow the checked segment.

## Task 7 — Verify & commit

- [x] `TMPDIR=.tmp` runs: React component + safelist suites, Vue component
      suite, demo multi-toggle suites — all green.
- [x] Commit by explicit pathspec: both components, CSS, both component tests,
      the five demo files, this plan.
