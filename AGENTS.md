# AGENTS.md

Working notes for agents (and humans) changing this repo. The long-form
history lives in `Learnings.md`; the design decisions behind features live in
`docs/superpowers/specs/`.

## What this repo is

A UI-kit monorepo publishing two packages from one shared source:

- **`react/`** — `@cjlapao/ui-kit` (React 18/19, tsup build, vitest).
- **`vue/`** — `@cjlapao/ui-kit-vue` (Vue 3, vite build, vitest).
- **`common/`** — the framework-agnostic source both kits share: `theme/`,
  `i18n/`, `utils/`, `types/` and the cross-framework feature modules
  (`chat/`, `gantt/`, `taskboard/`, …). `react/src/theme/Theme.ts` and
  `vue/src/theme/Theme.ts` are one-line `export *` re-exports of
  `common/theme/Theme.ts`.
- **`react/demo/`, `vue/demo/`** — the kit-docs playgrounds; their tests run
  under the owning package's vitest (`react/vitest.config.ts` picks up
  `demo/src/**` too).
- **`docs/superpowers/`** — `specs/` (design docs, one per feature) and
  `plans/` (implementation plans), dated `YYYY-MM-DD-<topic>`.

## The shared-source rule

Anything both kits must agree on — theme tokens, vocabularies, resolvers —
lives in `common/` and reaches each kit through its barrel, the way
`COMPONENT_FORMATS` does (`common/theme/ComponentFormat.ts` re-exported from
`common/theme/Theme.ts`). Never fork a token or a string union into one kit;
the whole point of `common/` is that there is one source of the truth.

## Component formats — the "views" decision

**Planning a component includes deciding whether it has different views.**
That is a design-time decision, made in the spec, not discovered later in a
PR. If the component does have views — a phone header variant, a tighter
column variant — its prop is:

```ts
format?: ComponentFormat; // from the theme engine; @default "desktop"
```

`COMPONENT_FORMATS = ["desktop", "tablet", "mobile"]` and
`type ComponentFormat` live in `common/theme/ComponentFormat.ts` and are the
kit's shared ladder:

| rung      | meaning                                                        |
| --------- | -------------------------------------------------------------- |
| `desktop` | the roomy, full composition — every part the component has      |
| `tablet`  | the same composition, dressed for tighter widths                |
| `mobile`  | the minimal view — only what a thumb-sized header has room for  |

The rules:

- **Never invent a rung or a private union.** No `variant="compact"`, no
  `"desktop" | "phone"` lists per component. A new view *shape* is a ladder
  decision, made in `common/`, not per component.
- **Draw the rungs you designed, and say so.** The `format` prop's JSDoc
  states what each rung renders and what it drops or ignores; the docs
  fixture (`PropDoc` rows) says the same for the playground page.
- **`StatCard` is the worked example**: `STAT_CARD_FORMATS`/`StatCardFormat`
  are the shared values, `desktop` is the stack, `tablet` wears the full
  stack at `sm`/`rounded-md`, `mobile` draws the one-line row — each rung
  has its own `describe` in `StatCard.test.tsx` and its own note in the
  playground hint.
- **A playground control exposes every rung; a test covers every drawn
  rung.** A rung nothing can select and nothing asserts does not exist.
- Component code branches on the value (`isMobile`, `isTablet` …); the theme
  exports the ladder and its meaning, not rendering machinery.

## Workflow

1. Spec first: `docs/superpowers/specs/YYYY-MM-DD-<topic>-design.md`,
   summarising decisions (with the rejected alternatives) and the public API;
   commit it before implementing.
2. Plan next: `docs/superpowers/plans/YYYY-MM-DD-<topic>.md`, tasks with
   verification steps; deviations are written into the plan, not silently.
3. Implement, keeping untouched renders byte-identical — class-list equality
   against an unpinned twin is the house test idiom.

## Commands

- Tests (from `react/` or `vue/`):
  `TMPDIR=$PWD/.tmp npx vitest run <pattern> --coverage.enabled=false`
  (full suite only when intended: `npm test`).
- Type-check + lint: `npm --prefix react run lint` (`tsc --noEmit` + eslint);
  `npm --prefix vue run lint` (`vue-tsc --noEmit`).
- Install everything: `npm run install:all` at the root.
- Never run `prettier --write` — the tree is unformatted at baseline.
- Commit only the files a task touched, by explicit pathspec; commit docs
  with the code they describe is fine, committing a whole dirty tree is not.
