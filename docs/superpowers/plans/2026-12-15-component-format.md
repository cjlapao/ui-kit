# Component formats — implementation plan

**Goal:** Ship the approved spec
([docs/superpowers/specs/2026-12-15-component-format-design.md](../specs/2026-12-15-component-format-design.md)):
the theme engine owns the kit's view ladder `desktop` · `tablet` · `mobile`
as `COMPONENT_FORMATS` / `ComponentFormat`, `StatCard` stops owning a private
list (`STAT_CARD_FORMATS` / `StatCardFormat` become the shared values) and
draws the middle rung — the full desktop composition, dressed `sm`/`rounded-md`
by default — and the new root `AGENTS.md` makes "does this component have
different views?" a design-time decision spoken in that vocabulary. React
draws the rungs; Vue re-exports the shared source and adopts per-component.

**Architecture:** A new framework-agnostic `common/theme/ComponentFormat.ts`
(the `surfaceTransparency.ts` pattern: module + a `Theme.ts` re-export line),
so `react/src/theme` and `vue/src/theme` publish it through their existing
barrels with no per-package edits. `StatCard` adds `isTablet` beside `isMobile`
and grows the two existing `??` default chains one rung each; no new tokens —
`"sm"` and `"rounded-md"` are existing `SurfacePadding` / `SurfaceCorner`
vocabulary. The playground's `Format` choice gains Tablet and a `hintFor`
note; the snippet printer already emits any non-default format.

**Ground rules:**

- Never break: `format` unset and `format="desktop"` must emit
  byte-identical classes to today; `format="mobile"` too — the ladder
  widening changes the accepted values, not the two existing renders.
- The theme module stays framework-agnostic: no React imports in
  `common/theme/ComponentFormat.ts`.
- No unescaped double quotes in prop `@default` strings (documented build
  hazard); docs copy follows the existing voice.
- Tests run with `TMPDIR=$PWD/.tmp npx vitest run … --coverage.enabled=false`
  from `react/`. Never `prettier --write` — the tree is unformatted at
  baseline.
- Only commit files this plan touches, by explicit pathspec; `.git` is
  read-only under the current sandbox, so a commit needs the user's approval
  and a rejected commit is not a task failure.

---

## Task 1 — Theme module (`common/theme/ComponentFormat.ts`, `common/theme/Theme.ts`)

- [x] New `common/theme/ComponentFormat.ts`: `COMPONENT_FORMATS = ["desktop", "tablet", "mobile"] as const`
      + `type ComponentFormat`, with the doc comment carrying the rung table
      and the per-component contract (draw what you sketched, document what
      each rung drops, never invent extra rungs).
- [x] `Theme.ts`, beside the `surfaceTransparency` re-export (:10):
      `export { COMPONENT_FORMATS, type ComponentFormat } from "./ComponentFormat";`
- [x] `react/src/theme/componentFormat.test.ts`: the ladder is exactly the
      three rungs, and `STAT_CARD_FORMATS` `toBe` `COMPONENT_FORMATS` —
      identity, so component and theme cannot drift.

## Task 2 — Component (`react/src/components/StatCard.tsx`)

- [x] Extend the existing `from "../theme"` import with `COMPONENT_FORMATS`
      and `type ComponentFormat` (direct-from-theme already, no barrel cycle).
- [x] `STAT_CARD_FORMATS = COMPONENT_FORMATS;` / `type StatCardFormat =
      ComponentFormat;` — names and barrel exports unchanged; the block
      comment and the `format` prop JSDoc gain the tablet rung (full stack,
      tighter dressing, explicit knobs still win).
- [x] `const isTablet = format === "tablet";` beside `isMobile` (:658); the
      chains become
      `padding ?? (isMobile ? "xs" : isTablet ? "sm" : "md")` and
      `corner ?? (isMobile ? "rounded-sm" : isTablet ? "rounded-md" : "rounded-lg")`
      (:674–675), comment updated from "either format" to any rung.

## Task 3 — Playground (`react/demo/src/kit-docs/components/stat-card/statCardPlayground.ts`)

- [x] `Format` choice gains `{ label: "Tablet", value: "tablet" }` between
      Desktop and Mobile; `statPropsOf` needs no change (it forwards the
      state value), the printer already omits `format` only at its default.
- [x] `hintFor`: a tablet note beside the mobile one — full composition,
      `sm` padding, `rounded-md`, knobs still speak.

## Task 4 — Tests (`react/src/components/StatCard.test.tsx`, playground tests)

- [x] `describe("StatCard — tablet format")`, the counterpart to the mobile
      suite: the whole stack renders (subtitle, trend, meta, footer,
      progress, pager present — the inverse of the mobile drops case); the
      card carries `sm` padding + `rounded-md` by default; an explicit
      `padding`/`corner` still wins; and a guard that desktop/mobile renders
      are untouched by the widening.
- [x] `statCardSnippet.test.ts` gains the rung cases — `format="tablet"` and
      `format="mobile"` printed, the default omitted, and the control column
      offered *exactly* `COMPONENT_FORMATS` — and the corner-chain source
      claim follows the new ternary.
  - *Deviation:* the preview test gained no case — the rung's rendering is
    component-tested, the knob's printing and schema are snippet-tested; a
    third copy of the same claim would only triple the maintenance.
  - *Deviation:* the tablet "whole composition" fixture drops `body` — a
    `body` legitimately replaces the subtitle, so asserting both the
    subtitle and a `body` would have been a test that lies about the card.
    The literal `rounded-md` class check became the pinned-twin equality
    instead: corner tokens are names, `"rounded-md"` *emits* `rounded-2xl`,
    and pinning the emitted class would freeze the radius map into a test.

## Task 5 — `AGENTS.md` (new, repo root)

- [ ] Short orientation (packages, the `common/` shared-source rule, the
      spec→plan flow, how to run tests) + the headline convention:
      planning a component includes deciding whether it has different views;
      if it does, `format?: ComponentFormat` comes from the theme engine,
      every drawn rung is documented, playground-exposed and tested.

## Task 6 — Verify

- [ ] `npx tsc --noEmit -p tsconfig.json` (react) adds no new error.
- [ ] `npx vitest run src/theme/componentFormat src/components/StatCard` green;
      the demo `stat-card` preview/snippet tests green.
- [ ] `npx eslint` clean on the touched files.
- [ ] Commit by explicit pathspec: spec (done, `b45eac5d`) → plan →
      implementation + tests + `AGENTS.md`.
