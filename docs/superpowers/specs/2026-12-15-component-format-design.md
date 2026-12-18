# Component formats — a shared view vocabulary in the theme engine

Date: 2026-12-15 · Modules: `common/theme/ComponentFormat.ts`,
`react/src/components/StatCard.tsx`, `react/demo/src/kit-docs/components/stat-card/`

Reference: the mobile-format spec
([2026-12-15-statcard-mobile-format-design.md](2026-12-15-statcard-mobile-format-design.md)),
which introduced `format="mobile"` as a component-local union. This promotes
that vocabulary into the theme engine, because more components are going to
wear different "views" and each one re-inventing its own string union is how
`"compact"`/`"wide"` dialects start.

## Summary

The kit gains a shared treatment ladder — **`desktop` · `tablet` · `mobile`** —
declared once in the framework-agnostic theme source, exported as
`COMPONENT_FORMATS` / `ComponentFormat` the way `SURFACE_TRANSPARENCIES` is,
and picked up by both the React and Vue barrels with zero new plumbing. The
ladder names the *rung*, not the rendering: **which rungs a component draws is
a per-component design decision**, documented on its `format` prop.

`StatCard` stops owning its own list: `STAT_CARD_FORMATS` becomes the shared
array and `StatCardFormat` the shared type (names kept, so no import breaks),
and the card gains the middle rung — **`format="tablet"` draws exactly the
desktop composition, dressed tighter** (`sm` padding, `rounded-md` corner by
default; an explicit choice still wins through the same `??` chain that made
the mobile row pin `xs`/`rounded-sm`).

`AGENTS.md` is created at the repo root with the design-time rule: when a new
component is planned, deciding *whether it has different views* is part of the
design, and the `format` prop must speak the theme engine's vocabulary.

## Decisions (from brainstorming)

1. **Shared vocabulary, per-component drawing** (over a theme-level prop
   resolver, and over per-component private unions). The theme exports the
   ladder and its meaning; components branch on the value. A table-driven
   `resolveFormatProps` is machinery for exactly one consumer today — the
   `??` chains in `StatCard` already read better. A private union that
   re-lists a subset is exactly the dialect drift the shared list exists to
   prevent.
2. **`tablet` on `StatCard` is genuinely intermediate, not an alias.** The
   full desktop content tree renders — subtitle, trend pill, meta strip,
   footer, progress, pager, `actions`, `square`, `iconPlacement` all live —
   with tighter surface dressing. A dead prop value reserved for later, or a
   second condensed tree nobody has sketched, would both be worse.
3. **Names are kept, not invented.** `STAT_CARD_FORMATS` and `StatCardFormat`
   stay exported; they are now the shared values. `format` remains an
   explicit prop — no media-query autodetection, no container queries; the
   app knows which shell it is in.
4. **React draws the tablet rung; Vue is vocabulary-only for now.** Same
   scope rule the mobile row followed: Vue's `StatTile` family is untouched
   and re-exports the shared source as-is, so Vue components adopt the ladder
   per-component when their own view decisions are made.

## Public API

```ts
// common/theme/ComponentFormat.ts
export const COMPONENT_FORMATS = ["desktop", "tablet", "mobile"] as const;
export type ComponentFormat = (typeof COMPONENT_FORMATS)[number];
```

Re-exported from `common/theme/Theme.ts` beside the `surfaceTransparency`
line, so `react/src/theme` (`export * from "./Theme"`) and `vue/src/theme`
publish it through their existing barrels — no per-package export edits.

```ts
// react/src/components/StatCard.tsx
import { COMPONENT_FORMATS, type ComponentFormat } from "../theme";
export const STAT_CARD_FORMATS = COMPONENT_FORMATS;
export type StatCardFormat = ComponentFormat;
```

`components/index.ts` keeps exporting both names unchanged; consumers of
`format="desktop" | "mobile"` keep compiling, and `format="tablet"` joins the
accepted values.

## The ladder

| rung       | meaning                                                            |
| ---------- | ------------------------------------------------------------------ |
| `desktop`  | the roomy, full composition — every part the component has         |
| `tablet`   | the same composition, dressed for tighter widths                   |
| `mobile`   | the minimal view — only what a thumb-sized header has room for     |

The table lives in the module's doc comment, with the contract: a component
draws the rungs it needs, documents per rung what renders and what is dropped
or ignored, and never invents extra rungs. `desktop` stays `@default`.

## StatCard tablet rung

`const isTablet = format === "tablet"`, beside the existing `isMobile`. The
only render change is the two default chains:

```ts
const effectivePadding = padding ?? (isMobile ? "xs" : isTablet ? "sm" : "md");
const effectiveCorner =
  corner ?? (isMobile ? "rounded-sm" : isTablet ? "rounded-md" : "rounded-lg");
```

`"sm"` and `"rounded-md"` are existing `PanelPadding` / `SurfaceCorner`
vocabulary — no new tokens, nothing for the safelist to learn. Everything the
desktop tree draws, tablet draws, from the same `SIZE_TOKENS` table; the
mobile row's `MOBILE_SIZE_TOKENS` stays mobile-only. `gradient`, `tone`,
`active`/`pulse`, hover and drilldown behaviour are format-independent and
untouched. The `format` prop's JSDoc and the `STAT_CARD_FORMATS` comment gain
the tablet paragraph, and no unescaped double quotes land in a `@default`
string (a documented build hazard).

## Playground

`statCardPlayground.ts`: the `Format` choice gains
`{ label: "Tablet", value: "tablet" }`. The props builder already forwards
`format` verbatim and the snippet printer omits it only at its default, so
choosing Tablet prints `format="tablet"` with no printer change. A tablet
entry joins `hintFor` beside the mobile note: same composition, tighter
dressing, explicit knobs still win.

## Testing & docs

`react/src/theme/componentFormat.test.ts` (new, in the theme test family):

- the ladder is exactly `["desktop", "tablet", "mobile"]`;
- `STAT_CARD_FORMATS` is the shared array — `toBe`, identity, so the two can
  never drift (this test imports the card's module, which is the point: the
  theme owns the values, the component borrows them).

`react/src/components/StatCard.test.tsx`, `describe("StatCard — tablet
format")` — the counterpart to the mobile suite:

- tablet renders the whole stack the mobile row drops: subtitle, trend,
  meta, footer, progress, pager controls all present;
- it dresses tighter by default: `sm` padding and `rounded-md` on the card
  element, measured the way the mobile "tighter by default" case does;
- an explicit `padding` / `corner` still wins;
- desktop and mobile renders are byte-for-byte what they were (the existing
  suites cover them; one guard case that the ladder widening changed nothing
  at the two old values).

Playground: `statCardPreview.test.tsx` gains a tablet preview case;
`statCardSnippet.test.ts` covers the `format="tablet"` snippet.

`AGENTS.md` (new, repo root): a short orientation — the packages and the
`common/` shared-source rule, the spec→plan flow in `docs/superpowers/` —
and the headline convention: **planning a component includes deciding whether
it has different views; if it does, `format?: ComponentFormat` comes from the
theme engine, every drawn rung is documented and tested, and the playground
exposes each rung.**
