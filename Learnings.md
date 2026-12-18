# Project Memory & Lessons Learned

> **Agent Instruction:** Read this file before starting any task to avoid repeat mistakes.

## Top-Level Patterns (High Priority)

### How to add a new icon to the registry (repeatable workflow — first done for `Brain`, 2026-11-28)

The React components directory is the single source of truth; Vue and both
`registry.ts`/`index.ts` files are all generated from it. Never hand-edit
`react/src/icons/registry.ts`, `react/src/icons/index.ts`, or anything in
`vue/src/icons/`.

1. **Clean the raw SVG first** (SVG Repo / Figma exports are never clean):
   - Remove the `SVGRepo_bgCarrier` / `SVGRepo_tracerCarrier` /
     `SVGRepo_iconCarrier` wrapper `<g>`s, `id` attributes, `version`,
     `xmlns:xlink`, `xml:space`, `aria-hidden` / `role` / `class` on the root
     (Iconify exports carry `class="iconify iconify--…"` + `aria-hidden` +
     `role="img"` — the class points at an Iconify stylesheet that never ships,
     and a-hiding an icon component is wrong for consumers), HTML comments and
     metadata elements (`<title>`, `<desc>`) — keep the inner shapes.
   - **Carrier stripping gotcha**: drop bgCarrier/tracerCarrier with a strict
     empty-tag regex (`<g id="SVGRepo_…" …></g>`), but iconCarrier *holds* the
     shapes — unwrap its wrapper tags keeping the content. A greedy
     `[\s\S]*?</g>` strip swallows the shapes with it; the `<g`-leftover and
     path-count guards catch both mistakes before any write. Don't anchor
     shape guards to `$` — heredoc pastes end with a newline (`\s*$`).
   - **Replace every hardcoded colour with `currentColor`** (`fill="#0F0F0F"` →
     `fill="currentColor"`; for stroke icons, `stroke="#..."` →
     `stroke="currentColor"`). Watch for colour hidden in a CSS class —
     exports like `<style>.st0{fill:#000000}</style>` + `class="st0"` on the
     paths (the fill is invisible to a `fill=` grep): delete the `<style>`
     block and put `fill="currentColor"` on every classed path. **Multi-colour
     exports collapse to one `currentColor` silhouette** — that's the kit
     convention (overlapping shapes merge; the icon reads by shape, not colour).
     A root `stroke="#000"` / `stroke="#000000"` must be dropped too (every shape
     inherits it).
     Non-`path` primitives (`<ellipse>`, `<circle>`, `<rect>`, `<polygon>`) are fine as-is —
     verify them by **attribute set**, not string prefix (junk attrs like
     `class` shift the prefix), and keep their geometry attrs byte-exact.
     When the source puts the fill on the root
     `<svg>` (e.g. `fill="#000000"`, paths inheriting), **move it down onto the
     paths** and set the root back to `fill="none"` — match `Bug.tsx`, don't
     keep a root fill. This is what makes the icon follow the current
     text colour like every other icon — verify with
     `grep -o 'fill="[^"]*"'` / `stroke=` on the result: only `none` or
     `currentColor` are allowed. (The hardcoded colour isn't always black —
     `#292929` greys appear too; same fix.)
     - **Periodic monochrome audit** (run after ~10 additions): scan
       `react/src/assets/icons/*.svg` for `(fill|stroke)="…"` outside
       `none|currentColor` and the components for hex/`style=`. Found legacy
       drift — the assets were the stale side, the `.tsx` is the runtime
       source of truth and the asset should be mirrored to it: `UX`/`Complete`
       carried `fill="#000000"` on the **root** (fixed to `none` + per-path
       `currentColor`), `Windows` root fill shadowed an inner
       `fill="currentColor"` group, `Close1`/`Library` had path-level black,
       `Image.svg` kept a full-canvas `fill="white"` rect its `.tsx` had
       already dropped. Exempt by user decision: brand icons (`Docker`,
       `PodmanDesktop` incl. real `<linearGradient>` defs + `style=`),
       `ReverseProxyOld` (Old-variant) and **orphan assets** with no
       component/registry entry (`tags.svg`, `Cluster.svg` — grep the registry
       first; editing dead files is churn). Gotcha: `grep … | head || echo
       "clean"` never prints "clean" — the pipe status is `head`'s, the
       fallback is dead code; count with `grep -c` first.
   - **Drop identity `<defs>`/`clipPath` export junk.** Figma exports wrap
     content in `<g clip-path="url(#clipN_…)">` plus a `<defs>` whose rect
     equals the full viewBox — a clip that clips nothing. Delete the attribute,
     the `<defs>` block, and its generated ids together; keeping duplicate ids
     across inlined icons makes them steal each other's clip. Only keep a clip
     if its shape is genuinely smaller than the viewBox (check the rect vs the
     viewBox numbers before deleting).
   - Keep the original `viewBox` (do not resize paths to force 24×24) and
     `fill="none"` on the root `<svg>`.
   - **Never invent a `fill-rule`/`clip-rule` the source doesn't have.** Icons
     with holes (checkered flag, donuts) often rely on default *nonzero*
     winding with reverse-wound subpaths; adding `evenodd` silently changes the
     render. Copy whatever the source declares, exactly — and drop
     attribute-less nested `<g>` wrappers (no transform/clip on them = safe to
     flatten; the React components keep paths directly under `<svg>`).
     **Sketch/Figma export groups are different**: they carry real state —
     a `transform="translate(…)"` is geometry (flattening the group would shift
     the icon), and a group-level `fill-rule="evenodd"` is inherited by the
     path. Keep one `<g transform>` wrapper and push `fill-rule` (plus the
     `fill`) down onto the path; drop the group's `id`/`stroke="none"`/
      Nested group `fill-rule`s *chain* — take the innermost one
      (`SwitchOn`: Page-1 said `evenodd`, the child group overrode it back to
      `nonzero`, so the path emits with NO rule = default nonzero; copying the
      outer `evenodd` would have filled the switch track solid).
      The Vue generator passes `<g>` children through
     `innerHTML` untouched, so this survives conversion (verify `transform` and
     `fill-rule` appear in the emitted file).
   - **Drop invisible hit-area filler shapes** — exports include a full-canvas
     invisible shape: `<path fill="none" d="M0 0h24v24H0z">` (path form) or
     `<rect x="0" y="0" width="{vbW}" height="{vbH}" fill-opacity="0">`
     (Clarity's rect form — it still *captures pointer events*, so drop it
     rather than keeping it "just in case"). Don't confuse it with real `<rect>`
     geometry like `Backup`'s tray bar — the tell is 0,0 + full-canvas +
     invisible fill. No kit icon has one. When verifying `d` strings, filter it
     out before comparing counts.
   - **Drop no-op default/dead attributes** — e.g.
     `preserveAspectRatio="xMidYMid meet"` *is* the SVG spec default,
     `baseProfile="full"` / `enable-background` are legacy leftovers,
     `fill-opacity="1"` is the default, and `stroke-width`/`stroke-linejoin`
     without any `stroke=` paints nothing. No kit icon carries any of them.
    - **Transcribe CSS-class/inline styling before deleting it.** Illustrator-
      style exports (`DollarClipboard`) put shared styles in
      `<defs><style>.cls-1,.cls-2{fill:none;stroke:#020202;…}</style></defs>`
      and reference them via `class="cls-N"`; others (`PriceTag`) hide the
      colour in an inline `style="fill:#231f20"` on the path — React renders
      `style` verbatim, so a hardcoded colour survives everything except an
      explicit transcription. Delete the `<defs>`/`<style>`/`style=` and the
      attribute-less wrapper `<g id data-name>`, but first copy each class
      declarations onto its elements as attributes (`fill`, `stroke` →
      `currentColor`, `stroke-width` minus the `px` suffix,
      `stroke-miterlimit`, plus per-class extras like `stroke-linecap="square"`
      only on the elements whose class declares it). Native `<line x1 y1 x2 y2>`
      primitives survive verbatim (same rule as `<rect>`/`<circle>`).
      **Generate multi-element icons by positional index, never by
      `find()`-style prefix lookup** — a self-referential `startsWith` test
      returns the first match for every element and silently duplicates
      geometry; assert the element count *and* that all extracted geometries
      are distinct, then compare asset-vs-tsx as per-element attribute *sets*
      (parse `[\w-]+="…"` pairs; a naive `\w+` key regex mangles kebab
      attribute names).
2. **Drop the cleaned SVG** at `react/src/assets/icons/<Name>.svg` (PascalCase
   file name = icon name).
3. **Create the React component** `react/src/icons/components/<Name>.tsx`
   following `Bug.tsx` exactly: `forwardRef<SVGSVGElement, SVGProps>`, spread
   `{...props}` then `ref={ref}` on `<svg>`, **JSX camelCase attributes**
   (`fillRule`, `clipRule`, `strokeWidth`, … — kebab-case gets silently dropped
   by React; the vitest suite fails on it), `fill="currentColor"` on paths, and
   `<Name>.displayName = "<Name>";`.
   - Do **not** run `react/scripts/generate-icons.ts`: it wipes and rebuilds
     the whole `src/icons` dir (formatting churn on 140+ files). It exists only
     as a bulk bootstrap.
4. **Verify the long `d` strings survived copying** — diff the path data of the
   pasted file against the original with node:
   `s.match(/\sd="([^"]*)"/)[1]` (regex needs the leading `\s` or it matches
   `id="…"` instead). Use `matchAll` to check **every** path, and collapse
   whitespace (`replace(/\s+/g, " ")`) before comparing — exports sometimes
   line-wrap inside `d`, and collapsing is safe there because whitespace only
   separates numbers.
   - **≥5 paths (or any path with 500+ chars): skip manual pasting entirely.**
     Save the raw original to a temp file and *generate* both the asset SVG and
     the `.tsx` mechanically with a node one-liner: `matchAll(/<path d="([^"]*)"[^>]*>/g)`
     out of it, re-emit with `fill="currentColor"` per path (first `Robot`).
     Then "verify" is trivially re-running the same extraction — drift becomes
     structurally impossible instead of hoped-for.
5. **Regenerate, in this order** (from repo root):
   - `node scripts/generate-icon-registry.mjs` → `react/src/icons/registry.ts`
   - `node scripts/generate-icons-index.mjs` → `react/src/icons/index.ts`
   - `cd vue && npm run generate:icons` → mirrors every React component into
     `vue/src/icons/` and rewrites `vue/src/icons/registry.ts` + `index.ts`.
     Expect the Vue diff to be big the first time — it realigns stale hand
     edits with the React list; that is correct.
     Run it **from `vue/`** (`tsx` resolves from `vue/node_modules`; plain
     `npx tsx …` from the repo root tries to download it and dies in the
     sandbox). If the npm script itself is blocked, call the local binary
     directly: `TMPDIR=$PWD/../.icon-tmp ./node_modules/.bin/tsx
     scripts/generate-vue-icons.ts`.
6. **Validate**: `cd react && npx vitest run src/icons/icons.test.ts` (drift
   guard + kebab-attribute guard) and a `tsc --noEmit` on the new files. The
   demo `IconsPage` lists `iconRegistry` automatically — no demo edit needed.
- **Sandbox/gotcha**: `tsx`/`vitest` write IPC pipes/temp dirs under
  `TMPDIR` (default `~/.cache/go-tmp`, read-only in the sandbox). Prefix the
  commands with `TMPDIR=<workspace-relative writable dir>` (e.g.
  `TMPDIR=$PWD/.tmp npx tsx scripts/generate-vue-icons.ts`) instead of
  escalating sandbox access.
- **Registry entry cost**: adding `Foo.svg` + `Foo.tsx` + the two generator
  runs produces exactly 3 added lines in the react `registry.ts`
  (import / `IconName` union / map entry) — anything more means the generator
  picked up something unintended.

## Technical Debt & Gotchas

| Date | Category | Insight / Lesson | Ref |
|---|---|---|---|
| 2026-07-04 | TypeScript | When adding a new member to a discriminated union used as a theme object key, add a corresponding entry (typically `empty()`) in ALL theme override objects (`button`, `buttonHover`, `buttonActive`, `buttonActiveHover`); TypeScript literal narrowing requires exhaustive mapping. | button-glass-variant T2 |
| 2026-07-04 | Tailwind | Tailwind v4's scanner does not emit arbitrary values (e.g. `backdrop-saturate-[1]`); any new arbitrary values must be manually added to `styles.css` via `@source inline()` directives in the safelist. | button-glass-variant T2 |
| 2026-07-04 | Vue | When inserting a conditional sibling `<div>` into a Vue template that already has a `v-if`/`v-else` chain, wrap the new div with `<template v-if>` / `<template v-else>` — otherwise it breaks the `v-else` pairing with the nearest preceding `v-if`. | button-glass-variant T4 |
| 2026-07-04 | Vue | Defining a `ref` from a `const` tuple element (`ref<typeof ARR[number]>("val")`) causes Vue's compiler to generate esbuild assignment warnings (assigning to readonly type). Use a named string union type instead. | button-glass-variant T8 |
| 2026-07-04 | Testing | When unit-testing Vue components that use `TooltipWrapper`, the default test mock renders `<div><slot /></div>` without tooltip text content — assertions checking for tooltip text in HTML will fail. Assert button existence and HTML structure instead. | button-glass-variant T6 |
| 2026-07-04 | Tooling | The GitHub review bot is the PR author, causing MCP/`gh` to reject self-reviews with HTTP 422 ("Can not approve/request changes on your own pull request"). Configure a separate reviewer PAT or submit reviews as COMMENT events. | button-glass-variant T1-T7 |
| 2026-07-07 | Process | When scoping a task that removes types, success criteria must only check what the task itself controls — never include criteria that depend on other tasks completing first. | theme-refactor-core T1 |
| 2026-07-07 | Type Migration | When narrowing a type union (e.g., removing semantic colors from a broader color type), audit ALL default values across every component — colors valid in the old type may not exist in the new union, causing silent runtime bugs. | theme-refactor-core T4, T5 |
| 2026-08-19 | Tailwind | The generated safelist covers only plain `bg/text/border-{color}-{shade}` shapes — opacity variants built in template literals (e.g. `Progress`'s track `bg-${color}-100/60`, `Panel`'s `subtleBg`) are never emitted, so those surfaces render transparent. Compose dynamic colours from Section-1 safelist shapes, or add the pattern to `scripts/generate-safelist.mjs` and regenerate. | WorkflowTracker |
| 2026-08-19 | Tailwind | Kit components are often dropped into a column far narrower than the viewport (e.g. the demo's split preview), so viewport `lg:` breakpoints mis-fire. Tailwind v4 ships container queries in core — `@container` on the root plus `@4xl:` variants makes a component responsive to its own box. | WorkflowTracker |
| 2026-08-20 | Tailwind | Safelist dynamic classes with `@source inline(...)`, NOT raw CSS in the `@layer utilities` block. Raw CSS emits a literally-named class (`.dark\:bg-slate-500\/15`) with no `:where(.dark, .dark *)` ancestor, so `dark:` styles apply in light mode too. `@source inline` feeds Tailwind a candidate it compiles with the variant intact — and it handles opacity modifiers fine. The pre-existing `dark:bg-{color}-600/{5..35}` block in the generator has this bug. | WorkflowTracker |
| 2026-08-20 | Tailwind | `Panel`'s `glass` / `liquid-glass` variants rendered with NO fill: the fill classes are built in template literals (`bg-${tone}-50/45`, `dark:bg-${tone}-500/15`, `border-${tone}-300/50`) and were never safelisted. Now emitted from `generate-safelist.mjs`. ~40 more dynamic opacity shapes across Tabs/Stepper/Alert/TreeView are still unsafelisted — audit with a grep for `-\$\{[a-z]+\}-[0-9]+/[0-9]+` before trusting any tinted surface. | WorkflowTracker |
| 2026-08-20 | Tooling | Headless Chrome with `--disable-gpu` silently skips `backdrop-filter`, so glass variants screenshot as plain transparent panels. Use `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader`, or verify via `getComputedStyle` + `--dump-dom` instead of trusting the image. | WorkflowTracker |
| 2026-08-20 | Design | A translucent card is not enough on its own — every *inner* surface (nested boxes, header bands, row highlights, node fills, hairlines) must go translucent too, or each one reads as a hole punched in the glass. Keep them as a token set switched by variant (`WorkflowTracker/surfaces.ts`), not as inline classes. Muted TEXT needs the same treatment: over a glass fill the light end of the neutral scale drops below AA. | WorkflowTracker |
| 2026-08-20 | Tailwind | `ring-1` with no ring-colour utility resolves to `currentColor` in Tailwind v4 (v3 defaulted to blue-500), so it paints a near-black rule on dark text. Always pair a ring width with an explicit `ring-*` colour, or use a border. Hit in `Panel` variant `outlined`. | Panel |
| 2026-08-20 | Tailwind | A colour-only class (`border-slate-300/50`, from theme tokens like `panel.liquidBorder` / `panel.border`) renders NOTHING without a width utility. `Panel` `liquid-glass` and `outlined` both shipped inert border colours for this reason — grep for tone tokens applied without a matching `border` / `ring-N`. | Panel |
| 2026-08-20 | Design | Decorative highlight/glow overlays must be FULL-BLEED (`inset-0`) and fade to zero alpha inside their own box. A partial-size box with a linear gradient fades on one axis only, so its other edges cut off hard and render as visible rectangles — that was Panel `specularMode="halo"`. Use stacked radial-gradient layers on one full-bleed element instead. | Panel |
| 2026-08-20 | Tailwind | A helper that returns class strings must return ONE concern. `getSpecularClasses` returned paint *and* layout while every caller also applied its own layout, so `inset-0` fought `inset-x-0 top-0 h-[10px]` and emission order silently decided the winner. Worse, its `halo` case concatenated three separate overlays into one string on one element — conflicting positions, sizes and gradient directions collapsing into one weak band. Split the concern; never let one class string carry two overlays. | glass.ts |
| 2026-08-20 | Design | A translucent control still needs explicit chrome. `variant="glass"` dropped the variant's colour classes (correctly — they paint an opaque fill) but replaced nothing, leaving Button/IconButton with no text colour, no rim and **no focus ring**. When a variant opts out of a token group, something must opt back in. | glass.ts |
| 2026-08-20 | Design | Contrast on glass is a function of fill opacity, not text colour — CSS cannot see the backdrop. A `{color}-900` label needs ~85 % fill to stay legible over a dark photo; at 55 % it fails. Ship sheer presets, but document which one is safe over busy backdrops rather than trying to auto-correct. | glass.ts |
| 2026-08-20 | Testing | Tests that encode a bug block the fix. The glass suites asserted Panel's fill shape (`bg-{c}-50/45`) for Buttons, plus removed semantic colours ('brand'/'success'/'danger') — 20 failures that had been treated as background noise for so long they hid real regressions. Fix or delete failing tests as soon as they stop describing intent. | glass.test.ts |
| 2026-08-20 | Architecture | A context default that silently no-ops is worse than one that throws. `IconContext` defaulted to `defaultIconRenderer`, which returns `null` for string icons — so every component taking an icon *name* rendered nothing unless the app wired an `IconProvider`, in both kits. React *elements* still worked, so it looked like flaky styling rather than a missing dependency, and it survived across 18 components. Default to the real implementation; keep the no-op as an opt-in. | IconContext |
| 2026-08-20 | Testing | Kit-wide behaviour needs one test that exercises the real wiring. The Button/IconButton/Toggle suites all `vi.mock` `useIconRenderer`, so the broken default stayed invisible behind a green suite. Added `IconRendering.test.tsx` with no mocks. Mocking the collaborator you are actually integrating with tests nothing. | IconContext |
| 2026-08-20 | Cross-kit | React and Vue carry parallel test suites over one shared `common/` module. Changing shared behaviour and updating only React's tests left 4 silent Vue regressions — including Vue's `Toggle` applying specular paint with no positioning, which the old helper had been smuggling in. After touching `common/`, run BOTH suites. | glass.ts |
| 2026-08-20 | Demo | Traits every demo needs belong in `PlaygroundSection`'s header, not copied per demo. Three React demos each carried their own background-image toggle — duplicate state, duplicate image imports, and a `showBg ? ... : ...` branch repeating the whole preview. Centralising it removed all three copies and made the trait consistent. | PlaygroundSection |
| 2026-08-20 | UX | Decouple a drag handle's visible width from its hit area. Shrinking the playground resizer to a 4px bar would leave a 4px hit target; the visible bar is 4px inside a 16px transparent button. Same rule for any thin draggable divider. | PlaygroundSection |
| 2026-08-20 | Vue/React | `Toggle` reverted every label click in BOTH kits. The row-level click handler emitted `!input.checked` in addition to the input's own change, so the second emit carried the value the toggle had just left. Only clicks on the visible track worked. Any row handler that supplements a native control must ignore clicks the browser already handled (`target === input || target.closest("label")`). | Toggle |
| 2026-08-20 | Tooling | `tsc -p` **aborts before checking anything** when a referenced project is misconfigured (TS6306/TS6310) — it exits with only those two config errors, which look harmless. The React demo had never been typechecked; fixing `tsconfig.node.json` (`composite: true`, `emitDeclarationOnly`) surfaced 28 real errors. Never treat "no source errors" as a pass without confirming sources were actually checked. | react/demo |
| 2026-08-20 | Tooling | Headless Chrome does not advance CSS animations under `--virtual-time-budget`, so animated effects screenshot identically at every offset and look broken. To verify one, set `animation-play-state: paused` with a negative `animation-delay` to freeze a chosen frame, then measure — e.g. a luminance profile across the element. | GlassBackground |
| 2026-08-20 | Design | A sweeping highlight needs shape, not just travel. A full-height rectangle sliding across reads as "a box moving" no matter how you tune the gradient. What sells it: skew (~18deg) so it reads as light at an angle, a narrow bright core falling off to nothing rather than a symmetric ramp, a small blur to kill the edges, and a sweep-then-rest cycle instead of continuous gliding. Put it in one CSS class — utility classes cannot express the shape. | GlassBackground |
| 2026-08-20 | Design | An effect nobody can see reads as a broken toggle. `GlassBackground`'s shimmer (`white/0.08`, mostly off-container) and ambient glows (unsafelisted colour, 0.12 opacity) both technically rendered, so the demo toggles "did nothing". Give an opt-in effect enough presence that switching it on is unmistakable. | GlassBackground |
| 2026-08-20 | Design | Derive the type from the runtime list, not the other way round. `TrueColor` was a hand-written union sitting next to a separate `colors` array, and `ButtonSize` next to hardcoded demo lists — both free to drift. Now `export const TRUE_COLORS = [...] as const` / `type TrueColor = (typeof TRUE_COLORS)[number]` (same for `BUTTON_SIZES`), so anything enumerating them stays in sync automatically. | Theme / Button |
| 2026-08-20 | Tailwind | You cannot simulate a `:hover` state by passing the hover classes as a plain `className` — both rules target the same property at the same specificity, so the stylesheet's own order decides, not the class attribute. `.hover\:x:hover` wins over `.x` by specificity, which is why real hover works while the simulation showed no change. To verify a hover visually, inject the computed declarations with `!important`. | glass.ts |
| 2026-08-20 | Design | An opacity step is a weak hover signal on a translucent control. Glass buttons stepped the fill 10 points on hover and the interior pixels came out identical over both a light page and a dark backdrop. Hover needs a channel that does not depend on the backdrop — here a brightening rim plus a shadow. | glass.ts |
| 2026-08-20 | Tailwind | **Never hand-write a variant class as raw CSS.** `.dark\:hover\:bg-blue-600\/45 { ... !important }` is a *plain class selector* — no `:where(.dark, .dark *)`, no `:hover`. It matched every glass control at rest, in light mode, and `!important` beat the real fill. Glass surfaces had been painted with their dark-mode HOVER colour since that block was written, which is why light-mode glass read as saturated navy with unreadable labels, and why hover appeared to do nothing (the hover fill was already on). The same block broke the Spinner's dark borders and the Toggle's peer-focus ring. Fixed by emitting all of them through `@source inline()`; the generated safelist went from 814 lines to 112. | generate-safelist.mjs |
| 2026-08-20 | Design | `loading` should not reuse the disabled dimming. Both Buttons set the disabled attribute while loading (correct — it blocks clicks), but `disabled:opacity-50` then faded the spinner, the one element that has to stay visible. Apply the dim only when genuinely disabled. | Button / IconButton |
| 2026-08-20 | CSS | Digits never centre in a circle by default. A line box spans ascender→descender, but numerals only occupy cap-height→baseline, so the unused descender space pushes them ~0.3px low (visible once it rounds, at badge sizes). Changing `line-height` does nothing — the asymmetry is font metrics. Fix with `text-box: trim-both cap alphabetic` (Chrome 133+), falling back to a ~`-0.05em` translate behind `@supports`. | Badge |
| 2026-08-20 | Method | Measure sub-pixel layout complaints, do not eyeball them. Render at `zoom: 8` (which scales layout, unlike `transform: scale`), screenshot, and compute the glyph bbox against the container bbox. My first visual read of this bug had the direction backwards — the digits looked high and were actually low. | Badge |
| 2026-08-20 | Tailwind | Never derive one class name from another at runtime. `SearchBar` built its clear-button focus ring with `tokens.ring.replace("focus-within:", "focus-visible:")` — the scanner only ever saw the `focus-within:` form, so the `focus-visible:` rule was never emitted and that button had no focus ring at all. Write both out, or generate both from the shared colour list. | SearchBar |
| 2026-08-20 | Design | Hand-written per-colour token maps drift and go incomplete. `SearchBar`'s covered 18 of 21 TrueColors (zinc/neutral/stone silently fell back to blue), carried a hex gradient table the design docs forbid, and had two copies of the clear button that had diverged. Generate from `TRUE_COLORS` and safelist the class shapes instead. | SearchBar |
| 2026-08-20 | Design | A control that sits beside another must reuse its surface tokens verbatim. `SearchBar` used `slate/80%` where `Input` uses `neutral-300` + solid white, so the two read as different controls side by side — obvious only once placed next to each other in the demo. | SearchBar |
| 2026-08-21 | CSS | An outer focus ring is painted outside the border box, so ANY ancestor with `overflow: auto\|hidden` shears it off — leaving hard square corners where the ring was cut. `Panel`'s body is `overflow-auto` by default, so every focusable control placed in a Panel loses its ring. `ring-inset` draws inside the border box and survives any container. `Input`, `Select` and `Combobox` still have the outer form. | SearchBar / Panel |
| 2026-08-21 | Design | Size and intensity scales belong in the theme, not in each component. `SearchBar` had a local 3-step size union while the theme already defined `ControlSize` (5 steps) and Button had its own copy. Consolidated onto `CONTROL_SIZES` / `ControlSize` + `GLOW_INTENSITIES` / `GlowIntensity`, with `BUTTON_SIZES` aliasing the shared list. `Input` is still on its own 3-step scale. | Theme |
| 2026-08-21 | Process | A declared prop that is never read is invisible to everyone. `Textarea` exposed `helpText` in its props interface — so it type-checked at every call site — and the component simply never rendered it. Props interfaces are a contract; grep the body for each one when auditing a component. | Textarea |
| 2026-08-21 | Repo | `react/src/pages/UxDemo/` is a DEAD duplicate of the demo app's `react/demo/src/pages/UxDemo/`. It is git-tracked, 3 files behind, diverged, not referenced by the kit's barrel and not bundled into `dist`. Edits there have no effect — the live tree is `react/demo/src/pages/`. | repo |
| 2026-08-21 | Design | Variant *surfaces* belong in the theme, not repeated per component. `Input`, `Textarea` and `SearchBar` each carried their own variant map, so the same named variant rendered three slightly different boxes. One `getInputVariantTokens(variant)` returning `{surface, text, icon, translucent}` fixes that and means a control never decides for itself what a placeholder should look like on glass. | Theme |
| 2026-08-21 | TypeScript | Two modules exporting the same type name through one barrel is a silent trap: `export *` from both `./components` and `./theme` yields TS2308 and the name resolves to neither. Hit when the theme gained `InputVariant` while both kits' `Input` still declared its own. Fix by making the component re-export the shared type rather than declaring a parallel one. | Theme / Input |
| 2026-08-21 | CSS | Anything a control paints outside its own border box — focus ring, gradient glow, shadow — is clipped by an ancestor with `overflow: auto\|hidden`, and `Panel`'s body is `overflow-auto` by default. Reserve padding on the wrapper and draw the effect inside it. The glow needs `pad ≈ inset + blur radius`, or the blurred edge still escapes. | SearchBar / Input / Textarea |
| 2026-08-21 | CSS | Replacing a whole padding token to drop one axis removes both. `variant === "underline" ? "px-0" : sizeToken.box` killed the vertical padding too, so the text sat on the rule. Split the token into `px` / `py` so an axis can be overridden on its own. | SearchBar |
| 2026-08-21 | A11y | Conditionally cloning a child to add accessibility wiring silently breaks the common case. `FormField` only cloned its control when there was a description/hint/error, so it only set the `id` then — a plain labelled field's `htmlFor` pointed at a non-existent id. Clone unconditionally; add the optional attributes conditionally. | FormField |
| 2026-08-21 | A11y | Two props that must agree will disagree. `FormField` took both `error` and `validationStatus`, so a field could show an error message while reporting `aria-invalid` unset. Derive the state from the content where one implies the other. | FormField |
| 2026-08-21 | Design | A container that is "a Panel with extras" should render a Panel, not re-implement the card. `FormSection` hard-coded one border/bg/shadow combination; delegating gave it every Panel variant, tone and corner for free and removed a parallel surface definition. | FormSection |
| 2026-08-21 | Design | Content on a translucent surface cannot pick its own colours — it does not know what it is sitting on. A `FormField` looks identical whether the card around it is opaque white or glass over a photo, and on the latter every `neutral-500` hint disappeared while the labels still read. Publish the surface through context (`SurfaceProvider` / `useSurfaceText`) and let content read `getSurfaceTextTokens(variant)`. Leave saturated error/success colours alone; only the neutral scale collapses. | FormSection / FormField |
| 2026-08-21 | Design | On a glass container, put glass controls inside it. A glass FormSection full of `flat` white inputs reads as solid slabs punched through the card; switching the inputs to the `glass` variant makes the whole thing one surface. Worth exposing as a demo control so the pairing is discoverable. | FormDemo |
| 2026-08-21 | Design | A variant with no fill must not use the copy colours tuned for one. `underline` is `bg-transparent`, yet it carried the same `placeholder:text-neutral-400 / dark:placeholder:text-neutral-500` mid-greys as the opaque variants — a pair that only works against a known white or near-black field. Over a photo backdrop it vanished in both schemes. Fill-less variants take the high-contrast pair (darker in light, lighter in dark), same as glass. Note the limit: colour alone cannot rescue *light* copy-on-dark-image; without a substrate the app owns that contrast, exactly as it does for a bare heading. | Theme / SearchBar / Input / Textarea |
| 2026-08-21 | Process | Pulling a token map into the theme only helps the components that actually read every field. `Input` was switched to `getInputVariantTokens(variant).surface` but kept its own hardcoded `text-*`/`placeholder:*` and icon colours, so the theme fix for underline reached `SearchBar` and `Textarea` and silently skipped it. When centralising a token group, grep each field of the returned object at every call site. | Input |
| 2026-08-21 | Design | Token names that lie are worse than no names. `Panel`'s corner scale mapped `rounded` → `rounded-sm`, `rounded-sm` → `rounded-lg`, `rounded-md` → `rounded-2xl` — every name off by two steps — and `pill` was a duplicate of `rounded-lg`, so two differently-named options rendered identically. The scale itself was fine, so the names stay (call sites picked them by eye) but the map now lives in the theme next to `getSurfaceCornerRem`, which reports the radius each token really produces so a demo can label them honestly. | Theme / Panel |
| 2026-08-21 | Design | The `underline` input rule generalises to containers: `simple` is a Panel with no shadow, no ring and a fill that drops to 15% in dark mode, and it was using the copy colours meant for an opaque card — over a photo its subtitle and description washed out while the title held. Any surface without a guaranteed substrate belongs in `TRANSLUCENT_SURFACES`. | Theme / Panel |
| 2026-08-21 | Tailwind | An arbitrary value written inside a TS string literal is not always picked up: `"rounded-[2rem]"` in the theme produced no rule in the built CSS, while every bare utility beside it did. Prefer a real scale step — v4 ships `rounded-4xl` at exactly 2rem. Check `dist/index.css` for the class before trusting a new arbitrary value. | Theme |
| 2026-08-21 | Process | `// @ts-nocheck` at the top of a demo hides broken wiring, not just noisy types. `PanelDemo` passed `onChange={(value) => setPanelTone(value)}` to `Select`, which is a native `<select>` wrapper handing back a ChangeEvent — the tone picker had never done anything. Its tone list was also `info`/`success`/`danger`/`warning`/`brand`, none of which are TrueColors, so it fell through to the neutral fallback twice over. | PanelDemo |
| 2026-08-21 | Design | Enumerate demo option lists from the kit's runtime lists or they go stale silently. The Panel demo offered 3 of 7 corners, 3 of 6 paddings, and `buttonVariantOptions` was missing `glass` — added to the type months after the list. `ButtonVariant` and `ButtonWeight` are now derived from `BUTTON_VARIANTS` / `BUTTON_WEIGHTS`, like every other scale. | constants.ts / Button |
| 2026-08-21 | Design | Third copy of the same card, third set of bugs. `TimelinePanel` re-implemented `Panel`'s shell — `variantShellStyles` plus its own `<section>` — and had already gone stale: the switch had no `liquid-glass` branch, so it fell through to a string with `backdrop-blur-2xl` and no fill or rim, and that variant rendered as an invisible box. Rendering a real `Panel` deleted the copy and brought all eight surfaces, the tone, the glass props and the corner/padding scales with it. Same lesson as `FormSection`. | TimelinePanel |
| 2026-08-21 | React | A component that publishes a context cannot read it in the same render. `Panel` renders `SurfaceProvider`, so `TimelinePanel`'s own body — passed as children — can call `useSurfaceText()`, but code inside `TimelinePanel` above the `<Panel>` cannot. Split the consumer out (`TimelineEmptyState`) rather than threading the tokens down by hand. | TimelinePanel |
| 2026-08-21 | CSS | A staggered entry animation needs `backwards` fill. Without it a row with a 300 ms `animation-delay` paints at its final opacity for those 300 ms and then snaps to the keyframe's start — a visible flicker that looks worse than no animation. Also: `box-shadow` does not apply to SVG shapes, so an SVG pulse ring has to be a scaling stroked circle with `transform-box: fill-box`. | styles.css |
| 2026-08-21 | Testing | jsdom implements neither `matchMedia` nor `ResizeObserver`, and a component using either throws on mount. Those stubs belong in `src/test-setup.ts`, not copied into each test file — `useIsDark` alone reaches several components. | test-setup.ts |
| 2026-08-21 | Design | A local copy of "which variants are see-through" is a time bomb. `WorkflowTracker/surfaces.ts` kept its own `TRANSLUCENT_VARIANTS`, so when `simple` was reclassified in the theme the tracker carried on giving it opaque inner surfaces — solid boxes punched into a see-through card. `isTranslucentVariant` now reads `getSurfaceTextTokens(variant).translucent`, and a test asserts the two agree for every surface. | WorkflowTracker |
| 2026-08-21 | Process | A demo that wraps its preview in an opaque box cannot show a glass component. `WorkflowTrackerDemo` rendered the tracker inside `bg-neutral-100 dark:bg-neutral-950`, which sat on top of the playground's background image — so the four see-through variants had nothing to be see-through against and looked identical to the solid ones. | WorkflowTrackerDemo |
| 2026-08-21 | Design | A `Partial<Record<TrueColor, …>>` map with a fallback that is not in the map is a crash, not a fallback. `CollapsibleHelpText` covered 6 of 21 tones and fell back to `toneTokens.neutral!` — `neutral` was never a key, so the non-null assertion silenced the type error and the other 15 tones dereferenced `undefined` at render. Generate the map from `TRUE_COLORS` and make the fallback a key that exists. | CollapsibleHelpText |
| 2026-08-21 | CSS | A ring colour without a ring width paints nothing. The tone tokens set `focus-visible:ring-{color}-200` but never `focus-visible:ring-2`, so the control had no visible focus indicator at all while looking, in the source, as though it did. Any `ring-{color}` needs a `ring-{n}` beside it. | CollapsibleHelpText |
| 2026-08-21 | Design | Put the inset on the interactive element, not on the card around it. The card carried `p-4` and the trigger sat inside it, so the hover wash was a smaller box floating in the middle of the card instead of filling it. Give the card `padding="none"` and let the trigger own the padding plus `rounded-[inherit]`, with `rounded-b-none` when content follows so it does not round off mid-surface. | CollapsibleHelpText |
| 2026-08-21 | A11y | Wrapping a whole paragraph in the disclosure button makes the paragraph the button's accessible name, and it changes as the text expands. Keep the click target but give it a stable `aria-label` ("Show more" / "Show less") plus `aria-controls` pointing at the region. | CollapsibleHelpText |
| 2026-08-21 | A11y | A hardcoded id string is a bug the moment the component is used twice. `CollapsiblePanel` shipped `id="collapsible-panel-content"` and `aria-controls="collapsible-panel-content"`, so two panels on one page produced duplicate ids and every header pointed at the first panel's content. `useId` per instance, and label the region with `aria-labelledby={headerId}` rather than a fixed `aria-label="panel content"`. | CollapsiblePanel |
| 2026-08-21 | A11y | A key handler on a composite header fires for its children too. `onKeyDown` on the header div had no `event.target !== event.currentTarget` guard, so activating a header action with Enter also toggled the panel. Clicks were guarded by `stopPropagation`; keys were not. | CollapsiblePanel |
| 2026-08-21 | CSS | `grid-template-rows: 0fr → 1fr` animates to a content's natural height; `max-height` cannot. The old version transitioned to `calc(min(320px,65vh) + minExpandedHeight + 4rem)` — a guess that either clipped tall content or coasted through empty space on the way open. Collapsing with the grid trick also needs the region to be `inert` (not `hidden`, which is `display:none` and kills the transition) so collapsed content is neither focusable nor announced. React 19 wants `inert={true}`; an empty string is dropped. | CollapsiblePanel |
| 2026-08-21 | React | Never put editable content in a React key. `KeyValueArrayField` keyed its rows `${pair.key}-${index}`, so every keystroke in a key field changed the key, React unmounted the input and mounted a fresh one, and **focus was lost after every character** — the control was effectively unusable for typing a key. Keep a stable id per row, generated on add and spliced out on remove at the same index. | KeyValueArrayField |
| 2026-08-21 | React | A controlled component that mirrors its `value` prop into state is neither controlled nor uncontrolled. `useState(value)` plus a syncing `useEffect` meant the field moved on its own even when the parent ignored `onChange`, and every edit went through two renders. Read the prop directly. | KeyValueArrayField |
| 2026-08-21 | Design | A repeated word-button is heavier than the row it belongs to. Four rows meant four wide rose "Remove" buttons stacked down the side. An icon button with an `srLabel` and a tooltip carries the same meaning at a fraction of the weight, and leaves room for the value column. Column headings turn two unlabelled boxes into a table. | KeyValueArrayField |
| 2026-08-21 | Design | A union type is how a product's taxonomy gets welded into a shared kit. `SmartVariableSource` was `"global" \| "system" \| "service"` and the regex encoded the same alternation, so a consumer with its own groups produced tokens the kit silently refused to match. Groups are caller-supplied data now (`{ id, label, icon, tone, variables }`) and the id is just an identifier in the pattern. | Variables |
| 2026-08-21 | Design | Product rules in a shared resolver are the same trap one level down. `resolveVariable` hard-coded one product's domain name, its derived `host_url`, and an allow-list of runtime variables. The kit now ships only a lookup over the supplied groups; anything derived comes from a caller-supplied `resolve` callback. | smartVariables |
| 2026-08-21 | JS | A `/g` regex is stateful. `SMART_VAR_REGEX` was shared and callers did `new RegExp(SMART_VAR_REGEX)` or `.test()` directly, so `lastIndex` leaked between calls and matches were skipped on alternate invocations. Build a fresh instance per call from `.source`. | smartVariables |
| 2026-08-21 | Design | Four components, four copies of the same `while (regex.exec(...))` loop and four badge palettes — none with a dark-mode partner, so every badge was invisible on a dark page. One `splitSmartValue` and one `SmartVariableBadge` now serve `SmartInput`, `SmartValue`, `VariablePicker` and `MarkdownEditor` in both kits. | SmartVariableParts |
| 2026-08-21 | Design | "Not found" and "declared but empty" are different failures and rendered identically, so a typo looked exactly like an unset default. Separate them: unknown tokens get a dashed rose badge and a count, valueless ones a soft amber "empty". | SmartVariableParts |
| 2026-08-21 | Tailwind | The safelist covers the *prefixed* ring colours, not the bare one. `focus:ring-{c}-400/60`, `focus-within:…` and `focus-visible:…` are all emitted, so a component that paints its ring from a state flag (`isEditing && "ring-2 ring-blue-400/60"`) rather than a CSS pseudo-class gets `ring-2` with no colour — `currentColor` — and the ring renders black. Same failure as `ring-1` on Panel. Check `dist/index.css` for the exact class shape, prefix included. | generate-safelist.mjs |
| 2026-08-21 | Testing | A controlled component needs a stateful test harness. Passing a bare `vi.fn()` as `onChange` leaves `value` frozen, so a test that types and then asserts on the result silently measures the wrong string — it looked like an insertion bug in the component when the harness was at fault. | SmartInput |
| 2026-08-21 | DOM | `focusout` with a null `relatedTarget` does not mean focus left your widget — it means nothing focusable received it. Clicking a popover's own header, a label, or the gap between rows produces exactly that, so treating it as "dismiss" closed the picker whenever the user touched its chrome. Let a document-level `mousedown` own pointer dismissal (target outside the trigger *and* the panel) and let blur handle only a keyboard move to another focusable element. | SmartInput |
| 2026-08-21 | Tailwind | Classes from a plugin you do not install are inert, and they look like working code. `InfiniteScrollPanel` styled its scrollbar with `scrollbar-thin scrollbar-track-neutral-100 …` from `tailwind-scrollbar`, which is in neither kit's dependencies — six classes doing nothing in both frameworks. The kit's own idiom is `[&::-webkit-scrollbar]:…`. Grep package.json before trusting a plugin-shaped class. | InfiniteScrollPanel |
| 2026-08-21 | Design | One prop, two meanings, is a bug waiting to happen. `threshold` was multiplied by a magic 50 to make a pixel distance for the scroll sentinel *and* compared against `items.length` as a minimum item count. Split into `rootMargin` (px) and `minItems` (count). | InfiniteScrollPanel |
| 2026-08-21 | DOM | Use an IntersectionObserver for a scroll sentinel, not a debounced handler diffing `getBoundingClientRect`s. The old one missed fast scrolls, re-ran on every window resize, and could not see the sentinel inside a nested scroller that had not scrolled yet. Same for width: observe the element, not `window` — a panel inside a resizable split changes size while the window never does. | InfiniteScrollPanel |
| 2026-08-21 | Design | A rejected fetch that only reaches `console.error` renders as the end of the list. Give it a visible error state with a retry, and give the finished list an end marker so "no more" and "broken" never look the same. | InfiniteScrollPanel |
| 2026-08-21 | Tailwind | A hand-written `grid-cols-1..5` ladder silently collapses to one column at six. Compute `gridTemplateColumns: repeat(n, minmax(0,1fr))` inline instead — no ladder, no safelist entry, no cap. | InfiniteScrollPanel |
| 2026-08-21 | CSS | A scrollbar is painted at the *scrolling element's* border edge, so padding the card around it leaves the bar floating inside with a strip of card still visible to its right. Put the inset on the scroller itself: the bar then hugs the card edge while `padding-right` keeps the content clear of it. `Panel` gets `padding="none"` and the body owns the padding. | InfiniteScrollPanel |
| 2026-08-21 | Process | Three declared props, none of them destructured. `AppDivider` documented `height`, `width` and `margin` and the component signature read `({ className })` — every one of them silently ignored, in both kits. Third time this pattern has appeared (`Textarea.helpText`, `TimelinePanel.lineColor`): when auditing a component, grep the body for each prop name. | AppDivider |
| 2026-08-21 | Tailwind | Never build a class by concatenating the caller's `className`. `${className}-line` turned `mx-4` into the nonsense class `mx-4-line`, and emitted a bare `-line` when no class was passed. A caller's class is opaque — compose with your own, never interpolate into one. | AppDivider |
| 2026-08-21 | CSS | `self-stretch` only sizes the cross axis. A horizontal rule carrying just `shrink-0 self-stretch` inside a flex row had **zero width** and painted nothing; the vertical case looked fine, which is what hid it. Size the line along its own axis — `w-full` horizontal, `self-stretch` vertical — and measure the rendered box rather than trusting the screenshot. | AppDivider |
| 2026-08-21 | CSS | A fractional border width rounds unpredictably: `w-[1.2px]` renders as 1px, 2px or nothing depending on the display's device pixel ratio. Use whole pixels, applied inline when Tailwind's 1/2/4/8 border ladder is too coarse. | AppDivider |
| 2026-08-21 | A11y | `aria-hidden` on a whole badge deletes the only copy of the information. `Badge` hid itself unconditionally, so a screen-reader user never heard the count — the number is the entire point of the component. Hide the *dot* (it carries no value) and let the digits be read. When a caller supplies a richer `label`, put `role="img"` + `aria-label` on the root and hide the digits, rather than adding an `sr-only` duplicate — a second copy in the DOM breaks `textContent` assertions and copy-paste for no benefit. | Badge |
| 2026-08-21 | Design | The dot form should *be* the dot. `Badge dot` rendered an 18px transparent box with an 8px dot inside, so its `border` drew a visible ring around empty space, the footprint never matched what you could see, and `BadgeIcon`'s corner positioning was computed against a phantom box. Also left a `content` variable built and never used. | Badge |
| 2026-08-21 | Process | A demo under `@ts-nocheck` hides invalid values, not just noisy types. `BadgeDemo`'s "Variants" row passed `primary`/`secondary`/`success`/`danger`/`warning`/`info` as tones — none are TrueColors, so all six fell back to blue and the row showed six identical badges while claiming to demonstrate variety. | BadgeDemo |
| 2026-08-21 | Design | A CSS custom property nobody reads is a prop that does nothing. `CustomIcon`'s `color` and `hoverColor` wrote `--icon-color` / `--icon-hover-color` and not one rule in either kit consumed them; the icons paint with `fill="currentColor"`, so the CSS `color` property is what actually tints them. Fourth instance of the dead-prop pattern — grep for the *consumer* of a custom property, not just its setter. | CustomIcon |
| 2026-08-21 | A11y | `alt=""` as a default is the worst of both: `aria-label=""` is ignored, so the icon is neither hidden nor named. Treat a missing name as decoration (`aria-hidden`) and a supplied one as `role="img"` + `aria-label`. And an `onClick` on a bare `<span>` — no role, no tabindex, no key handler — is a target no keyboard user can reach; render a real `<button>`. | CustomIcon |
| 2026-08-21 | Process | `console.warn` in a render body fires on every render, not once. Gate developer warnings on a module-level `Set` of what has already been reported. | CustomIcon |
| 2026-08-21 | Design | A fallback branch that rebuilds its own class string drops everything the main path computed. `CustomIcon`'s missing-icon placeholder used the raw `className` and none of the size classes, so an unknown name rendered at zero size and collapsed the layout around it. Share the computed classes; vary only the content. | CustomIcon |
| 2026-08-21 | Design | A ternary whose branches are identical is a transition that can never fire. `DetailItemCard`'s toggle carried `transition-transform` plus `${expanded ? "rotate-0" : "rotate-0"}` — the animation was wired up and pointed at nothing, next to a `+`/`−` text glyph where every other disclosure in the kit uses a rotating chevron. It also set a bare `expanded` class on the root that no stylesheet defines. | DetailItemCard |
| 2026-08-21 | DOM | A component prop that shares a name with a DOM handler collides when the props extend `HTMLAttributes`. `onToggle(expanded: boolean)` is not `ToggleEventHandler`, so it must be `Omit`ted from the extended type — and from any inner props type whose rest is spread onto an element. | DetailItemCard |
| 2026-08-21 | Design | A row should not `stopPropagation` on its own click. `DetailItemCard` swallowed every click it handled, so an ancestor listening for selection never heard it. Stop propagation only where two handlers genuinely overlap — here, the expand toggle inside the clickable row. | DetailItemCard |
| 2026-08-21 | Security | SVG is not an inert image format. `DynamicImg` decoded caller-supplied base64 and handed it straight to `dangerouslySetInnerHTML` / `v-html` — a live stored-XSS sink, since a "dynamic image" is by definition data the app did not author. SVG can carry `<script>`, `on*` handlers, `<foreignObject>` holding HTML, SMIL that animates an attribute into a handler, `<style>` with `@import`, and `<image>`/`href` fetching a remote URL. `common/utils/sanitizeSvg.ts` rebuilds the document from an element/attribute **allowlist** so unknown input fails closed, and returns `null` — meaning "show the fallback", never "render the original". | DynamicImg |
| 2026-08-21 | Tailwind | Two same-specificity utilities fighting are resolved by emission order, which is effectively arbitrary. A base `text-current` next to a `text-{tone}-500` meant `text-blue-500` lost and `text-violet-500` won — the built CSS emits `.text-blue-500`, then `.text-current`, then `.text-violet-500`. The tone looked broken for *some* colours only. `text-current` was redundant anyway: `color` already inherits. Never pair a static colour utility with a dynamic one on the same element. | DynamicImg |
| 2026-08-21 | Design | Regex-rewriting markup breaks the cases it cannot see. `.replace(/fill=".*?"/g, …)` also rewrote `fill="none"` — turning every outline-only icon into a solid blob — and every `<stop>` in a gradient, collapsing it to a flat block. Recolour on the parsed tree, skipping `none` and gradient stops. | DynamicImg |
| 2026-08-21 | JS | `value.includes("data:image/png;base64,")` accepts a string where the marker merely appears *somewhere*. Anchor data-URL checks with a `^data:` regex, and wrap `atob` in try/catch — malformed base64 throws, and unguarded it took the whole render tree down instead of showing a placeholder. | DynamicImg |
| 2026-08-21 | Tailwind | Two literals that must agree will stop agreeing. `HeaderGroup` set the gap with `ml-2` and positioned its separator with `left-[-4px]` — correct only while both stayed at those values, and impossible to expose as a `gap` prop. Drive both from one CSS custom property (`ml-[var(--gap)]`, `left-[calc(var(--gap)/-2)]`); the arbitrary variants emit fine and the rule cannot drift off-centre. | HeaderGroup |
| 2026-08-21 | CSS | `color-mix(in srgb, currentColor 25%, transparent)` gives a hairline that follows whatever surface it lands on, with no dark-mode class pair and no safelist entry — useful where a dynamic colour has to live *inside* an arbitrary variant, which Tailwind cannot safelist. `HeaderGroup`'s separator was a flat `bg-neutral-300` with no dark partner and all but vanished on a dark header. | HeaderGroup |
| 2026-08-21 | Process | Verify the exotic selector before rewriting it. `[&+&::before]:…` looked too clever to work, but the built CSS shows Tailwind emitting `.cls + .cls::before` correctly — so the sibling-separator mechanism was sound and only its colour and hardcoded geometry needed fixing. Checking `dist/index.css` first stopped a needless redesign. | HeaderGroup |
| 2026-08-22 | A11y | `aria-modal="true"` is a promise the component has to keep. `Modal` set it and trapped nothing — Tab walked straight out of the dialog into the page behind the overlay. Also: filtering focusable elements by `offsetParent !== null` is wrong twice over — it is `null` for any `position: fixed` element, and always `null` without layout (so it silently disables the trap in jsdom). Filter on `[inert], [hidden], [aria-hidden]` instead. | Modal |
| 2026-08-22 | React | Every mounted dialog adding its own `document` keydown listener means one Escape closes the whole stack. Keep a module-level stack of open ids and let only the innermost respond. | Modal |
| 2026-08-22 | React | `createPortal` puts the tree outside RTL's `container`, so `container.querySelector` finds nothing and CSS `contain` on an ancestor cannot isolate it either. Query through `document`, and measure one portalled instance per page rather than trying to lay several out side by side. | Modal |
| 2026-08-22 | Design | Delegating the card to `Panel` means inheriting its layout too. `Panel` wraps children in a plain block, so the dialog's `flex-1` body had no flex parent and a maximised window left the space under its footer empty. `flexBody` makes that wrapper a flex column — check what a shared container does to your children, not just what it paints. | Modal |
| 2026-08-22 | Design | Delegating the card to `Panel` only fixes the *outer* surface. `Modal` painted its own body, bodyHeader and footer with a hardcoded `bg-neutral-50 dark:bg-neutral-800/60`, so a glass dialog had a glass header and three opaque slabs below it. Any region a component paints itself has to branch on `getSurfaceTextTokens(variant).translucent` — the recessed fill and the hairlines both. | Modal |
| 2026-08-22 | Tailwind | "Apply then cancel" does not work between two utilities of the same specificity. `Pill` applied its size token (`h-6 px-3`) and then added `h-2 px-0` for `dot` in the same class list — emission order decides, and `.h-6` is emitted after `.h-2`, so `<Pill dot />` rendered as a full-size lozenge instead of an 8px dot. Choose the class set, do not layer a correction on top. Second instance today after `DynamicImg`'s `text-current`. | Pill |
| 2026-08-22 | Types | Props typed against the wrong element go unnoticed because most attributes overlap. `PillProps extends HTMLAttributes<HTMLDivElement>` on a component that has only ever rendered a `<span>`. Type against the element actually rendered. | Pill |
| 2026-08-22 | Design | Glass chrome is not one thing. `getGlassChromeClasses` bundled the rim, the copy colour, the hover response *and* the focus ring — right for a Button, wrong for a Pill used as a static label, where a rim that brightens under the cursor on something unclickable reads as a broken affordance. It takes `{ interactive }` now; `Button` keeps the full set, `Pill` asks for it only when it has an `onClick` or `onRemove`. | glass.ts / Pill |
| 2026-08-22 | Design | A second, hand-written copy of a shared scale drifts silently. `MultiSelectPills` carried its own `Record<TrueColor, {selected, ring}>` map in **both** kits, in which `red` painted `rose-500` and `green` painted `emerald-500` — two tones rendered as a different colour and nothing failed. The fix is not to correct the map but to delete it: render the kit's own `Pill` and let it own the tone. Rule from the checklist, earned again — never a hand-written per-colour map. | MultiSelectPills |
| 2026-08-22 | React | A default parameter of `[]` makes a *new array every render*, so any effect that lists it as a dependency re-fires forever. `MultiSelectPills` had `defaultValue = []` plus an effect that re-applied it — an infinite render loop for every uncontrolled use that did not pass one explicitly. It went unnoticed because the demo happened to be controlled, and it hung the test run rather than failing it. `defaultValue` means *initial*, exactly as on an `<input>`: `useState(defaultValue)` is the whole implementation, no effect at all. Vue's watcher form of the same bug does not loop, but it throws away the user's selection whenever a parent re-renders with an inline `:default-value="[]"`. | MultiSelectPills |
| 2026-08-22 | A11y | A hidden form input beside a pill that already carries `aria-pressed` gets announced twice. Mark the input `aria-hidden` + `tabindex="-1"` — it exists only to carry the value to a form submit. And a selection group whose two states differ by fill alone fails on the `neutral` end of the tone scale, where selected and unselected are nearly the same grey: an opt-in `checkmark` swaps the selected pill's icon for a tick so the state is not carried by colour. | MultiSelectPills |
| 2026-08-22 | A11y | White on a `{color}-600` fill is not readable. `Alert`'s `solid` variant measured **2.94:1** on yellow, 3.06 on lime, 3.20 on amber — under WCAG AA's 4.5:1 for **11 of the 21 tones**, and on the `-500` dark fill for 16 of them. Swapping to a dark tint does not rescue it either (`{color}-950` on `{color}-600` peaks at 4.94 and collapses to 2.5 on the neutrals): a mid-luminance fill has no contrast at either end. Step the fill one shade out instead — `-700` under white, `-400` under `{color}-950` — which clears 4.5:1 for every tone in both themes. Compute the ratios; do not eyeball a saturated fill. | Alert |
| 2026-08-22 | Design | One token bag shared by every variant means the variants that differ get it wrong. `getAlertColorClasses` returned a single `{icon, text, border, dismiss}` set, so `solid` — a saturated fill — painted its description `{color}-700` and its icon `{color}-500`, a dark tone on a tone of itself. Nothing failed; it was simply unreadable. Token getters take the variant: `getAlertVariantTokens(color, variant)`. | Alert / Theme |
| 2026-08-22 | A11y | `role="alert"` is an *assertive* live region — it interrupts the screen reader mid-sentence. Putting it on every callout means an informational banner rendered at page load talks over whatever the user was reading. Route it through the semantic axis: `danger`/`warning` get `role="alert"`, `info`/`success`/`neutral` get `role="status"` (polite), and the caller can force either. | Alert |
| 2026-08-22 | Types | A semantic name that is not in the colour union fails silently. Both kits' demos passed `tone="info" \| "success" \| "warning" \| "danger"` — none is a `TrueColor`, so all four hit the `?? currentTheme.alert.blue` fallback and the tone picker showed four identical blue alerts. The semantics were worth keeping; they belong in their own `intent` prop that resolves to a tone *and* an icon *and* a politeness. Still outstanding in `EmptyState`. | Alert |
| 2026-08-22 | Vue | `withDefaults` casts an absent prop whose declared type includes `Boolean` to `false`. `open?: boolean` meant the component could never tell "not supplied" from "controlled and closed" — every alert rendered as nothing — and `icon?: string \| VNode \| false` meant no alert ever showed one. Both need an explicit `default: undefined` to opt out of the cast. React has no equivalent trap, which is exactly why it survived the port. | Alert |
| 2026-08-22 | Tailwind | A class reaching the build "somehow" is not the same as being safelisted. `dark:bg-{color}-900/40` was arriving only through the legacy hand-written `common/safelist-classes.css`, which predates `TRUE_COLORS` — and for `red` it was not arriving at all, so a `danger` alert in dark mode kept its light `bg-red-50` under `dark:text-red-50` copy: white on pink. Grep the built `dist/index.css` per tone (`for c in $TRUE_COLORS; do grep -c ...`), never for one representative colour. | Alert / safelist |
| 2026-08-22 | CSS | `min-height` on an icon's box is not a free upgrade from a fixed height. `Alert` centres its glyph in a box the height of the *title's line*, which is what makes the two agree; the default glyph is one step taller than that line, so switching the box to `min-h-*` let it grow and pushed the glyph's centre ~3px below the title's. Measuring caught it — it is invisible in a screenshot. The box stays fixed for the calibrated default and relaxes to a floor only when the caller overrides `iconSize`, where a 32px glyph would otherwise spill outside a callout whose vertical padding is 6px. | Alert |
| 2026-08-22 | Design | A default that names a nonexistent icon fails silently and forever. `EmptyState`'s `icon` defaulted to `"Plus"`, which is not in the registry — the name is `"Add"` — so *every* empty state that did not pass an icon rendered `CustomIcon`'s missing-icon placeholder instead of a glyph, in both kits, for as long as the component has existed. It looked like a design choice. Assert that a default icon name resolves, the same way you would assert a default colour is in the scale. | EmptyState |
| 2026-08-22 | Tailwind | Use `outline` for decoration that has to sit on top of a shared container's border. `EmptyState`'s dashed rule wanted `border-2 border-dashed`, but it now renders `Panel`, which already sets `border` — two same-specificity width utilities whose winner is emission order. `outline-2 outline-dashed -outline-offset-2` composes with any variant (including the ring-based ones that draw no border at all) and takes no space in the box model. | EmptyState |
| 2026-08-22 | CSS | `h-[40%]` on a block in normal flow resolves to `auto`, because the parent has no definite height. `EmptyState`'s `size` prop mapped to `h-[N%] w-[N%]` for ten steps: the heights did nothing, and the widths silently fought `fullWidth`'s `w-full` — two same-specificity utilities again. A size prop on a *container* should scale its contents (icon, type, gaps), not try to set its own footprint. | EmptyState |
| 2026-08-22 | Vue | A prop named `onX` is also the handler Vue resolves for `emit("x")`. `EmptyState` called `props.onAction?.()` *and* `emit("action")`, so every click fired the caller's handler twice. Emit alone is correct — Vue looks up `onAction` on the parent's vnode props regardless of whether the child declares it. React has no equivalent, which is why the pattern survives a port. | EmptyState |
| 2026-08-22 | Design | Two booleans that only mean something together are one variant wearing a disguise. `disableBorder` and `transparentBackground` had to *both* be set to get a borderless, unfilled empty state; either alone left a half-drawn card, and `SplitView` set only `disableBorder` at two of its three call sites — so those placeholders kept a white fill nobody intended. That state is `variant="plain"`. | EmptyState |
| 2026-08-22 | CSS | A native `input[type=checkbox]` ignores `border`, `border-radius` and `background-color`. `Checkbox` kept `appearance: auto` and layered `rounded border border-neutral-300 bg-white dark:bg-neutral-900 checked:border-transparent hover:border-neutral-400 disabled:…` on it — measured on the rendered control: `border-width: 0`, `border-radius: 0`. The only class doing anything was `accent-color`. Worse, the page never sets `color-scheme`, so dark mode drew the browser's *light* widget. A themed checkbox has to be `appearance-none` plus a drawn box, or it is decoration over a control that ignores it. | Checkbox |
| 2026-08-22 | Tailwind | `peer-*` compiles to a **general sibling** selector (`.peer:checked ~ .peer-checked\:x`). A glyph nested inside the box that is the input's sibling is a *descendant of* a sibling, so it never matches. Every element that reacts to the input's state has to be a sibling of the input — the box, the tick and the dash all sit flat next to it inside one relative wrapper. | Checkbox |
| 2026-08-22 | Tailwind | Two classes for the same property under different state variants still collide on emission order. `peer-disabled:bg-neutral-100` beat `peer-checked:bg-{tone}-700`, so a *disabled checked* box lost its fill and its white tick vanished into the grey. Do not express a state by overriding another state's fill: the row's `opacity-60` already carries "disabled", so the disabled variant only needs to touch the border. | Checkbox |
| 2026-08-22 | Tailwind | Values that look like Tailwind but are not emit nothing and fail silently. `text-md` (the scale is `text-sm`/`text-base`/`text-lg`) left the `md` row with no type size, and `mt-0.2` (not on the spacing scale) left the `lg` row with no offset — both had been in the size table for as long as it existed. Grep the built CSS for a class you invented rather than trusting that it looks plausible. | Checkbox |
| 2026-08-22 | A11y | A tick is a *graphical* object, so WCAG asks 3:1 of it — and white on `{color}-600` measures 2.94:1 on yellow and 3.06 on lime. Same fix as `Alert`'s solid variant: step the fill to `-700` under white in light and `-400` under `{color}-950` in dark, which clears 4.5:1 on all 21 tones. This is now the kit's rule for any fill that carries copy or a glyph. | Checkbox |
| 2026-08-22 | Design | A variant token set that lands on a *differently shaped* control has to drop the parts that do not transfer. `InputVariant` carries a radius (`rounded-lg` / `rounded-none` / `rounded-xl`) which is right for a text field and wrong for a checkbox, whose radius comes from its size token — including it would have been a same-specificity fight. `getCheckboxVariantTokens` maps the same six names to fill/border/hover only, and `underline` (a control that is one rule) becomes the nearest idea a square can express: no fill, sitting directly on whatever is behind it. Reuse the variant *vocabulary*, not the variant's literal classes. | Checkbox / Theme |
| 2026-08-22 | Design | Two hand-written 21-colour maps in the same kit had the *same* two entries wrong. `Input`'s `toneTokens` emitted `rose-400`/`rose-500` for `red` and `emerald-*` for `green` — byte-for-byte the drift already found in `MultiSelectPills`. That is the signature of a map typed out once and copied: the mistakes travel with it. `SearchBar` had already been converted to `TRUE_COLORS.map(buildToneTokens)`; `Input` and `Textarea` were left behind. When one component in a family gets the generated treatment, convert the whole family in the same pass. | Input |
| 2026-08-22 | Design | Put the surface on the *wrapper*, not on the `<input>`. With the box on the input, icons have to be absolutely positioned and the input carries `pl-10`/`pr-10` to clear them — two magic numbers per size that drift the moment an icon changes size. `SearchBar` already put the surface on a flex wrapper with the input bare (`border-none bg-transparent`); porting `Input` to the same shape deleted the padding table, made the icons ordinary flex siblings, and let the disabled and validation states live on the box instead of fighting the input's own fill. | Input |
| 2026-08-22 | Tailwind | A validation state that also sets copy colour overwrites the variant's. `Input`'s status classes carried `text-neutral-900 placeholder:text-neutral-400 dark:text-neutral-100` alongside the border colour, so an errored `underline` or `glass` field lost the high-contrast pair it needs over a backdrop and got the solid-surface set instead. A status is a *border and ring*; leave the copy to the variant. | Input |
| 2026-08-22 | Tailwind | `disabled:bg-neutral-100` on a control whose fill comes from a variant is a same-specificity fight, and it turns a glass or underline field into an opaque grey slab. Dim the wrapper with `opacity-60` instead — third instance of this pattern today, after `Checkbox`'s disabled fill and `Alert`'s solid tokens. | Input |
| 2026-08-22 | Types | `map[key] ?? map.fallback` is not a fallback when `fallback` is not a key of the map. `InputGroup`'s tone map had six entries — indigo, blue, emerald, amber, rose, slate — and fell back to `toneTokens.neutral`, which was never defined; `as ToneTokens` silenced the type error, so the next line threw `Cannot read properties of undefined (reading 'ring')` and **fifteen of the twenty-one tones crashed the render outright**. A partial `Record` plus a cast is how a missing colour becomes a runtime crash instead of a wrong shade. Generate from `TRUE_COLORS`, and make the fallback a key you can point at. | InputGroup |
| 2026-08-22 | Design | A container that owns the box has to own the *variant* too. `InputGroup` renders its children `unstyled` and paints the surface itself, so with no `variant` prop a group could only ever be an opaque white card — even when the standalone `Input` next to it offered six surfaces. When you take styling responsibility away from a child, you inherit the whole of its API surface for that styling, not just the parts you happened to hardcode. | InputGroup |
| 2026-08-22 | A11y | `disabled` that only dims is a lie. `InputGroup` applied `opacity-60` to the group and passed nothing to its children, so the fields inside stayed focusable and editable while looking unavailable. It clones `disabled` onto each attachable child now, OR-ed with the child's own so one field can stay locked inside an enabled group. | InputGroup |
| 2026-08-22 | CSS | A `ring` is painted in the element's own background layer, so any child with an opaque fill paints over it. `InputGroup`'s addons sit flush against the group's edges with their own backgrounds, so the focus ring only survived in the gap *between* them — it read as a bar across the middle of the control rather than an edge around it, in every variant. `outline` is painted after all descendants (CSS painting order puts outlines last), so it clears the addons; `-outline-offset-*` keeps it inside the rounded corner instead of squaring off around it. Same technique as `EmptyState`'s dashed rule, for the same reason. | InputGroup |
| 2026-08-22 | Design | A focus indicator has to respect the variant it is drawn on. A full rectangular outline around an `underline` group contradicts the one thing that variant is — a bottom rule — and it is exactly what a standalone underline field deliberately avoids. `underline` takes its focus (and its error) on the bottom border instead; every other variant takes the outline. | InputGroup |
| 2026-08-22 | Design | Third hand-written tone map in the same family, drifting a *third* way. `Input` sent `red`→rose and `green`→emerald; `Select` sent `gray`, `zinc` **and** `stone` all to `neutral-500`, so three of the five neutral tones rendered as a fourth. Each map was typed out separately and each acquired its own mistakes — which is the argument for generating them, not for proof-reading them. `Textarea` is the last one left. | Select |
| 2026-08-22 | CSS | A native `<select>`'s dropdown is painted by the platform from the *select's own* `background-color`. Moving the surface to a wrapper leaves the select transparent, and the open list then falls back to the UA default — white text on white in dark mode. The `<option>` elements need their own fill (`[&>option]:bg-white dark:[&>option]:bg-neutral-900`), which is invisible in a screenshot because the popup is OS-drawn. | Select |
| 2026-08-22 | DOM | A `<option value="" disabled hidden>` placeholder is not what an uncontrolled `<select>` lands on — the browser selects the first *selectable* option, so the placeholder only ever appeared if the caller also passed `value=""`. Seed `defaultValue=""` when a placeholder is set and nothing else claims the value. | Select |
| 2026-08-22 | CSS | A native `<select>`'s dropdown is genuinely unstyleable beyond `color` and `background-color` on the options — until `appearance: base-select` (Chrome 135+), which swaps the platform widget for a real element exposed as `::picker(select)`, with `option:hover`, `option:checked` and `option::checkmark` all in reach. Both the select *and* its picker have to opt in or the browser keeps the platform widget. Wrap the whole block in `@supports (appearance: base-select)` so every other engine keeps the native popup: it is a progressive enhancement, never a dependency. | Select |
| 2026-08-22 | Tailwind | Tailwind v4 publishes every palette entry as a CSS variable (`--color-violet-500`), which is the way to get a *tone* into raw CSS. `Select`'s picker takes its hover and selected colours from `--ui-select-accent`, set inline as `var(--color-${tone}-500)` — no generated class, so nothing to safelist, and the stylesheet stays colour-agnostic. Merge such a style object with the caller's rather than letting `{...rest}` overwrite it. | Select |
| 2026-08-22 | Process | `showPicker()` needs transient user activation, so a dropdown cannot be opened from a headless screenshot script. `getComputedStyle(el, "::picker(select)")` resolves the pseudo-element's styles with the popup closed — enough to prove the rules match, the variables resolve, and dark mode swaps. Measure the pseudo-element when you cannot photograph it. | Select |
| 2026-08-22 | Tailwind | Two bugs hid in one line: `hasStatus && "ring-2 ring-inset"` plus a status token that only set `focus-within:ring-{colour}`. At rest the ring had **no colour**, so it resolved to `currentColor` and every errored or successful field wore a near-black 2px halo inside its coloured border — and separately, `border-rose-500` / `border-emerald-500` sat beside the variant's own `border-neutral-300`, a same-specificity collision. Measured in the built stylesheet: `.border-emerald-500` at byte 50976, `.border-neutral-300` at 56086, `.border-rose-500` at 60639 — so error turned rose and success stayed grey. A status is a border at rest and a ring on focus, and it has to *own* the border: `stripBorderColor()` removes the variant's colour (keeping width and sides, which `underline` needs) so only one class can apply. | Input / Select / Theme |
| 2026-08-22 | Build | A CSS file imported *from a component* does not necessarily reach the stylesheet consumers load. `Progress` did `import "./progress-animations.css"`, and tsup swept it into **`dist/markdown.css`** — an unrelated subpath export — while the shipped `dist/index.css` is produced separately by the Tailwind CLI from `src/styles.css`. So `@keyframes progress-shimmer` and `progress-stripes` were referenced by every bar and defined nowhere a consumer would load: the shimmer and stripe animations did nothing in the published package, and only worked in the demo because Vite resolved the import itself. Component CSS belongs in `styles.css`; grep the built stylesheet for a keyframe name before believing an animation ships. (`dist/markdown.css` existed *only* to hold these, and no longer exists.) | Progress |
| 2026-08-22 | A11y | A `prefers-reduced-motion` media query cannot override an inline style. `Progress` set `style={{ animation: "progress-shimmer 1.8s linear infinite" }}`, so the reduced-motion block that already switched off every other animation in the kit could not touch it. Move the `animation` into a class and pass only the *parameters* inline as custom properties (`--progress-duration`, `--progress-direction`); the class can then be neutralised. Verified with `--force-prefers-reduced-motion` plus `getAnimations()`. | Progress |
 | 2026-08-22 | A11y | Omitting `aria-valuenow` is the signal for an indeterminate progress bar — not a zero value, and not `aria-busy`. A bar that always publishes `aria-valuenow="0"` tells a screen reader the task is 0% done rather than that its extent is unknown. And `role="progressbar"` with no accessible name is announced as just "progress bar", so the visible label has to be wired up with `aria-labelledby`. | Progress |
 | 2026-08-23 | Build | `common/safelist.css` is a build artifact of `scripts/generate-safelist.mjs`, and it had gone stale: the generator had been rewritten (its own comments explain the old raw-`@layer utilities` block was *destructive* — a plain class selector matching every glass control at rest), but never re-run, so the file still carried the old block and was missing `dark:bg-{c}-500/25` — the dark half of `getSurfaceGlassFillClass(c, "light")`. A glass overlay would have been a 70%-opaque wash in light mode and *transparent* in dark, for all 21 tones. Re-run the generator whenever it or the theme changes, and verify per tone in the built CSS. | Theme / Spinner / Loader |
 | 2026-08-23 | A11y | `Spinner`'s visible label sat inside `role="status"` **and** in an sr-only span repeating it, so a labelled spinner announced its text twice. The visible copy *is* the announcement inside a live region; the sr-only fallback belongs to the unlabelled case only (`{label ? <visible/> : <span class="sr-only">Loading</span>}`). | Spinner |
 | 2026-08-23 | Design | `Loader`'s `size` was consumed only by the spinner branch — the progress branch hardcoded `size="md"`, so the prop silently did nothing on half the component. A prop that branches on a variant has to be checked against *every* branch; a dead prop is worse than a missing one because the API promises something the behaviour denies. `size` now drives ring diameter, bar height, and the title/label type together, off the shared `ControlSize`. | Loader |
 | 2026-08-23 | Design | `Loader`'s overlay wrote its glass fill inline (`bg-white/70 dark:bg-neutral-900/60`) while the container scale in `theme/glass.ts` says glass is `bg-{c}-50/70 dark:bg-{c}-500/25` — a second, drifting home for "what glass looks like", and one whose dark steps were not the safelisted ones. A component that draws a glass surface must take the fill from `getSurfaceGlassFillClass`; it is the only place whose steps the safelist covers, and it lets the overlay be tinted with its own tone for free. | Loader / Theme |
 | 2026-08-23 | Types | React's `Loader` accepted no HTML attributes at all (no `rest` spread), while its Vue twin forwarded `restAttrs` — `data-*`, `id` and `aria-*` went silently nowhere in React, and a headless probe that tried to tag an overlay with `data-probe` was the thing that surfaced it. The two kits must stay in step on the attribute surface too; when one gains `...rest`, the other already has it. | Loader |
 | 2026-08-23 | A11y | A loading spinner that spins forever violates `prefers-reduced-motion`. `animate-spin` is a class, not an inline style, so it can be neutralised — `motion-reduce:animate-none` on the ring, verified with `--force-prefers-reduced-motion` + `getAnimations()` (`1` → `0`). Every component that animates by default owes this one class. | Spinner / Loader |
 | 2026-08-23 | A11y | The button token table sat in the mid-luminance band for fills that carry copy: white on `{c}-500` measured 1.91:1 on yellow and 1.53:1 on lime (dark, white on `{c}-400`), and `{c}-600` copy on white was 2.94:1 on yellow — under WCAG AA for 9–15 of the 21 tones per state. The rule `Alert` and `Checkbox` already obeyed was simply not applied to the reference control: any fill carrying copy or a glyph steps to `-700` light / `-400` dark with a matched glyph (white / `-950`), and hover moves *further* out, never back. Ratios were computed over all 21 tones against Tailwind v4's oklch palette (via a headless canvas probe), not eyeballed — a saturated fill that "looks fine" in a screenshot is the case this rule exists for. | Button / Theme |
 | 2026-08-23 | Tailwind | A state can be safelisted in the *source* file and still absent from the build: the soft variant's dark ring `dark:ring-{c}-500/40` existed for **0 of 21** tones, ghost/outline dark hovers for 2, and solid's hover fill `hover:bg-{c}-800` for 2 — so those states fell back to `currentColor` (black) or the light-mode class. Worse, the first grep-based audit gave false *negatives* because Tailwind escapes `:` as `\:` **and** `/` as `\/` in the built CSS; a substring check without the escaping reported "present" classes as missing and vice versa. Verify per tone with an escape-aware script, not by eye and not by grepping one colour. | Button / Theme / safelist |
 | 2026-08-23 | Framework | A `<button>` inside a `<form>` is `type="submit"` by default, so every unspec'd Button submitted the form it sat in — invisible until a real form wrapped one. Both kits now default `type="button"` with an explicit `type="submit"|"reset"` still winning. A component that renders a native form element owes its caller the non-submissive default. | Button / IconButton |
 | 2026-08-23 | A11y | `"" ?? "Button"` is `""`. The icon-only fallback used `??`, so an empty-string child produced an sr-only span with no text — a button a screen reader announces as just "button". Name fallbacks must use `||`, because the empty string is the failure case `??` cannot see. | Button / IconButton |
 | 2026-08-23 | Design | `data-glass={glass}` recorded the *prop*, not the rendered state: `variant="glass"` rendered glass while reporting `data-glass="false"`. Data attributes that describe rendering must be computed from the resolved value (`isGlass`), so a probe or stylesheet querying them sees what is on screen. | Button / IconButton |
 | 2026-08-23 | Design | `accent` on a text Button was dead: it was only read inside the `isIconMode` branch, so a labelled button with `accent` rendered its variant unchanged. "The parent owns the fill, the control draws only its accent chrome" is a statement about the *mode*, not about whether the control has a label — both icon and text buttons take it. Grep the body for each declared prop (§5.3) is exactly the check that catches this. | Button |
 | 2026-08-23 | Types | Two components, two copies of one size table, already diverging in shape (Button: `{base, iconOnly, gap, icon, spinner}`, IconButton: `{button, icon, spinner}`). A scale that two controls need belongs in the theme — `getControlSizeTokens(size)` now feeds both, and the test is the brief's: would a second control need this? Yes, so it was never a component's. | Theme / Button / IconButton |
 | 2026-08-23 | Design | The Vue Button and IconButton each wrote the entire button template twice — tooltip branch and non-tooltip branch, ~70 duplicated lines each. Duplication is the breeding ground for drift (the two branches are how `??` vs `||`-style bugs survive on one side). `TooltipWrapper` already renders its child unchanged when `text` is absent, so the wrapper is unconditional and the button is written once. | Button / IconButton (Vue) |
 | 2026-08-23 | Demo | A playground whose controls feed a `shared` object spread into *every* specimen turns every specimen into a second live control — changing the colour re-painted the whole "Every variant" and "Size ladder" rows, so the demo could no longer show what a *variant* or a *size* is. The controls must drive exactly one "Current settings" button; every other block is a fixed specimen that varies exactly one named dimension (variant / size / tone / active) off a constant base, so it reads as a stable reference, not a second live control. "On a glass panel" is the same rule — it swaps the surface *under that one button*, not the backdrop of the whole page. | Button (demo) |
 | 2026-08-23 | CSS | An `inline-flex` button that is a *direct child* of a `flex flex-col` is a flex item, and the column's default `align-items: stretch` stretches its width to fill the cross axis — so the `fullWidth` prop was a no-op: the button looked full-width with the toggle *off* and the toggle had nothing left to do. The fix is the preview surface, not the component: put the button in a plain block surface (or give it `self-start`) so `inline-flex` sizes it to its content and `w-full` is the only thing that can widen it. A control that promises a `fullWidth` opt-in has to be demoed in a parent that does not already stretch it. | Button (demo) |
 | 2026-08-23 | Design | A drop shadow on hover reads as the surface *lifting off the page*, not as a state change — and it contradicted the flat, in-surface hover every other variant already used (solid darkens, soft/ghost/icon deepen their tint). Glass was the outlier: `getGlassChromeClasses` shipped `hover:shadow-md` because its 10-point fill step measured too subtle, so a shadow was bolted on to fake affordance. The right affordance is a *colour* response on every variant — darken for a dark fill, denser tint for a light one, a brighter rim for glass — and the fill step plus rim is enough; the shadow went. Verified by reading `getComputedStyle(boxShadow)` on a real `:hover` (`none`, not `shadow-md`). | Button / IconButton / Pill / Theme |
 | 2026-08-23 | Design | Icons paint with `currentColor`, so a button's glyph should match its text for free — *if* the icon's own SVG declares `currentColor`. Four glyphs (Search, Close1, Image, DockerCopy) instead carried a hardcoded fill (black, `#ff0000`, a white background rect) or no fill at all, so they rendered as SVG black regardless of the button's text colour: a white label next to a black icon. A glyph that cannot inherit is a brand logo, and `colored` is the one legitimate case for that. When auditing an icon set, grep the sources for any `fill`/`stroke` that is not `currentColor`; fix the **React** source, then regenerate the Vue icons — they are generated from React, never hand-edited. | Icons / Button |
 | 2026-08-23 | Design | To tint *only* the glyph without touching the text, do not pass a text class to the icon — wrap the rendered icon node in a `<span>` carrying an inline `color`. Because the glyph paints with `currentColor`, a `color` on an ancestor is what recolours it, and since the value is a caller-supplied raw CSS colour (hex/rgb), it must be an inline style, not a safelisted class. When the override is unset the wrapper is omitted entirely, so the glyph simply inherits the button's text colour. `iconColor` on Button (leading + trailing) and IconButton; verified by `getComputedStyle(path).fill` — white-on-blue default matches the label, `#ef4444` override turns only the glyph red. | Button / IconButton |
 | 2026-08-23 | Design | The glass hover now ignites its rim in the control's own tone instead of brightening the white rim: `getGlassChromeClasses` emits `hover:border-{c}-500 dark:hover:border-{c}-300` (resting rim stays neutral white so it doesn't fight the backdrop at rest). A colour + saturation jump on the *border* — glass's defining feature — reads far more strongly than a brightness nudge, and it is the state response the flat, in-surface hover needed once the shadow was gone. The light step `hover:border-{c}-500` had to be added to `scripts/generate-safelist.mjs` (only `…-200` and the dark `…-300` were safelisted); the dark step was already there. Verified per kit by `getComputedStyle(borderColor)` on a real `:hover` (`oklch(0.623 0.214 259.815)` = blue-500) with `boxShadow` still `none`. | Button / IconButton / Pill / Theme |
 | 2026-08-23 | Build | The demos import the kit's **built** `dist/index.css` (each demo's `index.css` does `@import "../../dist/index.css"`), not the source `styles.css`. So a change to the safelist (`common/safelist.css`) or any dynamically-generated class is invisible in a running demo until the kit CSS is rebuilt (`tailwindcss -i ./src/styles.css -o ./dist/index.css`). The signature of the trap: the class is present in the button's `className` and correct in source, yet it never paints — because the DOM has the class but the served CSS lacks the rule. Rebuilding Vue's CSS proved the new rule compiled (count went 0→1); the React demo stayed stale until its own `dist/index.css` was rebuilt. `dist/index.css` is an untracked build artifact, so the rebuild is a local step, not a commit. Always verify the class is in the *served* CSS, not just the source, before blaming the component. | Build / demo |
 | 2026-08-23 | Layout | A `position: fixed` menu teleported to `document.body` is laid out against the **viewport** and is *not* clipped by any `overflow` ancestor (only a containing-block-establishing ancestor like `transform`/`filter` would clip it). So the collision boundary is the viewport, full stop. The old `resolveBoundaryBounds` walked up for the nearest `overflow:hidden/scroll` ancestor and used *its* rect as the boundary; in the demo that container is a ~40,000px-tall `overflow-hidden` column, so the "does it fit below?" check measured room to `y≈8,032` instead of the real viewport bottom (`y≈1,024`), saw plenty of room, and dropped the menu off-screen instead of flipping up. Collapsing `resolveBoundaryBounds()` to `viewportBounds()` in both kits fixed every near-edge case. Verify by measuring the rendered `top` for an anchor near the bottom (flips up: menu bottom < anchor top) and near the top (drops down: menu top > anchor bottom). | DropdownMenu (React + Vue) |
 | 2026-08-23 | A11y | A menu-button that moves focus on open must do it on the **next frame** (`requestAnimationFrame`): a synchronous `focus()` in the open effect loses the race against the browser settling focus onto the trigger from the opening click, so focus lands on the trigger, not the first item. Roving `tabindex` (active = 0, rest = -1) plus Arrow/Home/End that skip disabled indices; Tab *closes* rather than traps because the menu is not modal. Focus is returned to the trigger on close **only** when the close was not an outside click (a `closedByOutside` flag set in the outside-`pointerdown` handler) *and* focus is left on `<body>` (Escape or item activation) — restoring on an outside click would steal focus and scroll the page back to the trigger. | DropdownMenu (React + Vue) |
 | 2026-08-23 | Test | Vue Test Utils does not fire an `immediate` + `flush: "post"` watcher's *initial* callback on `mount`, so mounting a floating menu already `open` leaves it unpositioned (`style.top` empty, still carrying the `invisible` class) until a reactive change re-runs the watcher. The reliable and realistic trigger is the open *transition*: mount closed, then `await wrapper.setProps({ open: true })` + `await nextTick()`. In jsdom the menu is `position: fixed` and teleported to the real `document.body`, so query it off `document`, not the wrapper, and fake `getBoundingClientRect` per element (recognise the menu by `role="menu"`; jsdom has no layout). | DropdownMenu (Vue) |
 | 2026-08-23 | Test | VTU removes `Teleport` content from `document.body` *asynchronously* on `unmount`, so a `document.querySelector('[role="menu"]')` in the next test can hit a previous test's leftover menu and assert against the wrong instance (signature: an identical `itemEls()` helper returns different counts on different runs). Sweep `document.body.querySelectorAll('[role="menu"]')` in `beforeEach`/`afterEach`. Related: the Vue kit's `test-setup.ts` does **not** load `@testing-library/jest-dom/vitest`, so `toHaveAttribute` is not a valid matcher — use `el.getAttribute("…")` / `wrapper.attributes("…")` + `toBe`. The React kit *does* load jest-dom, so the two kits' tests use different assertion idioms and a copy-paste will fail typecheck on one side. | DropdownMenu (Vue) |
 | 2026-08-23 | Framework | Wrapping a demo component in `<MemoryRouter>` when the app already renders a `<BrowserRouter>` throws react-router's invariant "You cannot render a <Router> inside another <Router>" — dev shows that message, but the **prod build surfaces it as `useLocation() may be used only in the context of a <Router>` plus a completely blank page** (the throw unwinds the whole root). Demo components that use router hooks (`SideMenu` calls `useLocation` for active-item matching) belong inside the app's existing router; if their `path`s must not hit real pages, add a catch-all "sink" route (`path="*"`) that names the clicked path, instead of faking a router per example. | SideMenu (demo) |
 | 2026-08-23 | Build | A demo that aliases kit source from a sibling package bundles each context-carrying dependency from **two physical node_modules trees** (demo's and the kit's) unless `resolve.dedupe` names it — so the prod bundle carried two react-router instances while `dedupe: ["react","react-dom"]` silently covered only React. Dev never shows it (optimizeDeps pre-bundles once). Signature in the built bundle: every router invariant string (`useLocation() may be used only…`) appears **exactly twice**. Fix: `dedupe: ["react","react-dom","react-router","react-router-dom"]`. Note the custom `resolveId` plugin in the demo config was never the cause — Vite's internal resolver wins for bare specifiers before user plugins run; instrumenting it proved zero calls. | react/demo (vite.config) |
 | 2026-08-23 | Build | A per-tone safelist grep against a **stale build artifact** reads as a missing class: the demo CSS was 16 s older than the kit's `dist/index.css`, so `group-hover:text-neutral-700` "failed" for neutral only, while the fresh dist emitted all 21 tones. Before trusting a negative per-tone check, confirm the artifact's mtime is newer than every input (generator output, theme source, kit dist) and re-run the build once. Related: `@source inline("…-{a,b,c}-…")` brace expansion in Tailwind 4.3.1 expands every member faithfully (verified with a minimal `compile()` repro — no special-casing of `neutral`), so "one tone missing" is almost always the artifact, not the expansion. | SideMenu / safelist |
 | 2026-08-23 | Layout | An offcanvas panel that clips via a `width: 0 ↔ 256px` transition on an `overflow-hidden` `aside` must keep its pull-handle and hover overlay as **siblings of the clipping box** (children of a `relative flex-shrink-0` wrapper), not descendants — at `w-0` every child is cut away, handle included. The alternative (fixed 256px panel + translate) fights the content: letting the content width follow the aside width makes the icon rail reflow so icons centre in the 68px rail with no absolute positioning. | SideMenu |
 | 2026-08-23 | A11y | A hidden drawer/offcanvas must be `inert` (React 19: plain boolean prop), not merely visually removed — `w-0`+`overflow-hidden` and `hidden`-style tricks keep the panel in the tab order and the accessibility tree, so keyboard users can reach links no one can see. Apply `inert` to the offcanvas panel when collapsed and to the mobile drawer when closed, in both the panel and its trigger-bearing header. | SideMenu |
 | 2026-08-23 | Layout | `CustomIcon` renders an `inline-flex` span, and an inline-level icon inside a **non-flex** `<button>` sits on the text baseline — the line box's descender space lifts the glyph ~2px above the row centre (measured via `getBoundingClientRect`: caret and action icons at −2px, their button boxes at 0). The row's `items-center` centres the *button*, not the glyph inside it; when auditing centre-alignment, measure the glyph's rect, not the control's. Fix: every icon-only button is a flex container (`inline-flex items-center justify-center`). | SideMenu / CustomIcon |
 | 2026-08-23 | Layout | `overflow: hidden` does not clip an absolutely-positioned descendant whose containing block is **not inside** the clipping element — it clips only when the clipping element is an ancestor of the element's containing block. The offcanvas panel content (`absolute inset-y-0 w-64`) was anchored to the `relative` wrapper, a *parent* of the `w-0 overflow-hidden` aside, so nothing was clipped and the icon painted 118px outside the zero-width aside (verified with `elementFromPoint` before/after). The fix is one class: `relative` on the aside. Pairs with the sibling-handle rule: the handle must live *outside* the clipping box, the content must live *inside* the clipping box's containing block. | SideMenu |
 | 2026-08-23 | Design | A hover overlay that opens over its own rail needs three things, each fixing a different failure: (1) keep it **mounted** and animate `opacity` + small `translateX` instead of mounting/unmounting — an instant appearance reads as a snap, default 250ms with a configurable `hoverTransitionMs` prop; (2) when closed it is `inert` + `pointer-events-none` — `opacity: 0` alone keeps every link in the tab order; (3) **empty the rail content while the overlay is open** — the panel fill is translucent (`bg-white/70`), so the rail's own icons show through the expanded panel, and both copies are focusable. The frosted fill revealing *other* page content behind the panel is the intended effect; revealing the panel's own rail icons is the bug. | SideMenu |
| 2026-08-23 | Design | The translucent hover *overlay* (a second, see-through panel mounted over the rail) was the wrong shape: with its 70%-alpha fill the rail's own icons bled through, and on multi sidebars the floating layer over the *secondary* sidebar read as a separate ghost div. The fix, matching PrimeVue's "div that grows" pattern, is to drop the overlay entirely and animate the **aside itself**: one solid panel (new opaque `solidFill` surface token, added to all four sidebar variants) whose `width` transitions 68px ↔ 256px (`transition-[width] ease-in-out` + inline `transitionDuration` = `hoverTransitionMs`, default 250ms — `ease-in-out` is the same cubic-bezier PrimeVue uses). The wrapper keeps a fixed `w-[68px]` in-flow footprint so the page content never shifts, the panel is `absolute inset-y-0 z-40 overflow-hidden`, and the hover handlers move from the 68px wrapper onto the aside so the pointer can travel into the grown part without closing it. One element, opaque, no double layer. Demo trap: the grown 256px panel overflows a narrow `w-56 overflow-hidden` example card by 32px — verify hover specimens with `getBoundingClientRect` clipping math, not just a screenshot. | SideMenu / Theme |
| 2026-08-23 | Layout | A toggle's state icons sat exactly where the thumb rests in that state (`iconOff` left / `iconOn` right), and the thumb — opaque, positioned, and later in the DOM — painted over both, so **no icon was ever visible** at any size. State icons belong in the half the thumb *leaves*: `iconOn` left (thumb is right while checked), `iconOff` right. The old `iconOn` also hardcoded `text-black` (twice), which would have been invisible on a dark tone fill anyway. Verify by measuring icon-rect vs thumb-rect overlap in the browser, not by reading classes. Same latent bug lived in the Vue template; React fixed first per the port order. | Toggle |
| 2026-08-23 | Test | The row-click toggle fired `onChange({ target: { checked: !input.checked } } as any)` — a hand-built event. For a **controlled** input the parent state and the event agreed, so it looked fine; for an **uncontrolled** one the input's `checked` was never flipped, so the app said "on" while the thumb still read "off" (divergence only visible when clicking the pill, never the label). Fix: `input.click()` — the browser flips the checkbox and runs the genuine change path, both modes. Related trap in the regression test: `e.target` is the *live* element, and a controlled React input is restored to its prop value after the event flushes — asserting `calls[0][0].target.checked` **afterwards** read the restored `false`. Capture `checked` inside the handler. | Toggle |
| 2026-08-23 | Build | A raw-CSS utility that only sets a Tailwind internal variable (`.backdrop-saturate-\[1\.2\] { --tw-backdrop-saturate: saturate(1.2) }` in styles.css, needed because @tailwindcss/cli does not compile arbitrary `backdrop-saturate` values) is **expanded by the CLI**: the built rule also carries the full `backdrop-filter: var(--tw-backdrop-blur,) … var(--tw-backdrop-saturate,) …` chain. So the class alone computes `backdrop-filter: saturate(1.2)` even without any blur utility. Consequence: on the glass Toggle the vibrancy class can sit unvarianted on the track for free — inert at rest behind the opaque neutral fill, and composed into `blur(8px) saturate(1.2)` the moment `peer-checked:backdrop-blur-sm` turns the fill translucent. When reasoning about which class sets `backdrop-filter`, read the *built* CSS, not the raw source rule. | Toggle / Build |
| 2026-08-23 | Layout | A switch's checked travel is **track width − thumb width − the inset on both sides** (2px each), so the thumb lands flush against the far wall: xs 28−12−4=12 (`translate-x-3`), sm 36−16−4=16 (`x-4`), md 44−20−4=20 (`x-5`), lg 56−24−4=28 (`x-7`), xl 64−28−4=32 (`x-8`). The old lg used `translate-x-6` (24px), leaving a 6px gap on the right of a checked track that read as a stuck thumb while the 2px left inset made it look asymmetric. The formula, not the eyeball, is the invariant — a new size is one arithmetic line. Verify with `getBoundingClientRect` in *both* states (checked right-gap 2, rest left-inset 2), and wait out the 200ms transform transition before measuring or the thumb is still mid-flight. | Toggle |
| 2026-08-23 | Design | The Toggle thumb carried a per-variant tone border (`border-blue-500`, `border-emerald-300`, …) that read as a stray outline on a plain white disc — the tone already lives on the track's `peer-checked` fill, so the rim was pure noise. Border gone from the component and the `thumb` field out of `ToggleVariantTokens` (all five variants); the thumb is now just `bg-white dark:bg-neutral-200` + `shadow-sm`. `ToggleSize` was widened from a local `sm|md|lg` to the shared `ControlSize` (`xs|sm|md|lg|xl`) — same one-line re-export pattern as `InputSize`/`TextareaSize`/`SelectSize` — and the playground's size control now uses the derived `controlSizeOptions` instead of a hand-written trio. | Toggle / Theme |
| 2026-08-23 | Layout | A toggle's state icon must be centered in the *empty half* of the track (width = track − thumb − 2×2px inset), not pinned to the wall beside a thumb-sized box: the old layout pinned a fixed 20px ("sm") glyph at `left-1`/`right-1` in a wrap the size of the thumb, and at md the empty half is exactly 20px wide, so the glyph's edge met the thumb's edge (zero gap) and at xs the 20px glyph overflowed the 12px half entirely. Fix: the icon wrapper *is* the empty half (`left-0.5`/`right-0.5` + per-size width `w-3`…`w-8`, `justify-center`) and the glyph scales with the track (~60% of track height: h-2.5/h-3/h-3.5/h-4/h-5), so gap-to-thumb and gap-to-wall stay equal and positive at every size (measured 1/2/3/6/6px). Pass the glyph size as the renderer's className — `hasExplicitSize` in CustomIcon suppresses the size token when the class carries an `h-`/`w-`. Verified with getBoundingClientRect on the *visible* half in both states; the hidden half sits at opacity 0 mid-track and will poison any overlap measurement if you pick it. | Toggle |
| 2026-08-24 | Layout | The value text of a native `<select>` is centred by the platform inside the select's **intrinsic content region** (≈24px, independent of the CSS line box), not inside the styled line box — so a `leading-*` larger than the text's natural line height left the value sitting 2.5px high at md (4px at xs) in a taller box. The fix is to make the line box *equal* to the intrinsic region (`leading-6`) so the platform's centring coincides with the box centre; control heights are unchanged because the region, not the line box, drives them. The forced line height also leaks into the popup: `<option>` elements inherit it, so each size pins its own option line height (`[&>option]:leading-4/5/6`) to keep dropdown row heights identical. Apply only to single, boxed selects — the underline variant's value intentionally sits clear of the rule, and multiple is a list. Verify by pixel-measuring the value-text centroid vs the box border (±0.8px after; was −2.5px), in light *and* dark. | Select |
| 2026-08-24 | Interaction | In the wrapper-span Select (surface + caret as flex siblings outside the `<select>`), clicks on the caret or the wrapper padding hit the span, not the select — `document.elementFromPoint` at the caret returned the span, so clicking the caret did nothing while clicking the box middle (the select's region) opened the dropdown. The fix is one `onClick` on the wrapper that forwards to `select.showPicker()`: guard with `disabled`/`multiple` and skip when `event.target === select` (the select's native click already opens the picker — forwarding too double-triggers), wrap in try/catch with a `focus()` fallback for browsers without `showPicker` (Firefox). `showPicker` is not on the TS DOM lib, so cast. Prove it end-to-end with a **real mouse click** on the caret (a synthetic `click()` lacks the user activation `showPicker` requires): the observable open state is `document.activeElement` becoming the selected `<option>` while the popup is up; a spy on `showPicker` counting exactly 1 call per caret click and 0 on box-middle clicks confirms no double-trigger. | Select |
| 2026-08-24 | Theme | When a control needs per-tone *colours* that classes cannot express — StatusSpinner's rotating ring has four border sides with four different values, and a `dark:` variant cannot reach an inline style — read the tone's own Tailwind variable (`var(--color-{tone}-400)`, emitted for all 21 tones in the built CSS) and derive the weaker shades with `color-mix(in srgb, var(…) 30%, transparent)`. One template generated from `TRUE_COLORS` in Theme.ts, zero per-colour data: the React kit carried a 5-entry `rgb()` table and the Vue kit a 21-entry one, each with slightly different alphas per colour — the exact hand-written map shape that has drifted in every previous component. The one class-shaped token (the dot's `bg-{c}-400 dark:bg-{c}-300`) already existed in the generated safelist, so no new safelist entries were needed. | StatusSpinner / Theme |
| 2026-08-24 | A11y | A status control that renders its visible label AND an `sr-only` copy of the same text announces the label twice in reading order (visible span, then sr-only span). `role="status"` already implies `aria-live="polite"` — the redundant explicit attribute is noise, and `role` belongs on the ROOT element (spinner + label as one unit) so a screen reader hears one sentence. Render exactly one of: the visible label, or the sr-only fallback (Spinner's pattern). StatusSpinner shipped both, permanently, for every labelled instance. | StatusSpinner |
| 2026-08-24 | Build | Per-tone safelist verification against the built CSS must grep the *class name substring*, not the full selector: Tailwind escapes the dot in fractional arbitrary values (`.border-\[1\.5px\]`, not `border-\[1.5px\]` as a fixed string) and the two kits' builds spell the `dark:` variant differently (React: `.dark\:bg-x-300:where(.dark, .dark *)`), so a pattern with a literal space or an unescaped dot reports 21 "missing" classes that are actually present. Verify `dist` mtime > source mtime first (stale artifact reads as a missing tone), then substring-check each `bg-{c}-…` / `dark\:bg-{c}-…` / `--color-{c}-…:`. | StatusSpinner / safelist |
| 2026-08-24 | JSX | In the kit-docs `PlaygroundPanel` pattern the opening tag is closed by a *standalone* `>` on its own line, after the last `controls={…}` / `preview={…}` attribute block — easy to omit when writing a new playground by hand. Omitting it fails confusingly: the parser stays inside the still-open tag's attribute list, so tsc reports `TS1003 Identifier expected` at the *closing* `</PlaygroundPanel>` line (plus `TS1109`/`TS1128` on the `);` and `};` after it), never at the opening tag where the mistake is. Also note a project with *any* file in a parse-error state makes tsc skip the semantic phase entirely — the known baseline type errors vanish from the output, which can mask that the run never typechecked at all. | kit-docs / PlaygroundPanel |
| 2026-08-24 | React / Vue | A class-string variable used as a *gate* drops its own content: `gridLineClass && "border-r"` is truthy when `gridLineClass` is set, but only the literal `"border-r"` reaches the class list — the colour (`border-neutral-200 dark:border-neutral-700`) never shipped, so bordered grid lines painted `currentColor` (invisible against the row text) instead of the rule colour. Both kits had it; unit tests only asserted `toContain("border-r")` and passed. When a condition carries a value into the output, template it: `` `${gridLineClass} border-r` `` — and assert the colour class, not just the width class. | Table |
| 2026-08-24 | React / Vue | Controlled state with a "cleared" value must be read with `!== undefined`, never `??`: `sortState ?? internalSort` treated a controlled `null` (parent cleared the sort) as absent and silently fell back to the internal state, so clearing a sort in controlled mode did nothing until the next toggle. `undefined` = uncontrolled, `null` = controlled-cleared — one `??` conflates them. Same fix in the write path (`if (sortState === undefined) setInternalSort(…)`); the prop type must widen to `TableSortState | null` or the parent can't express the clear. The legacy demo's `@ts-nocheck` had been hiding the `null`-not-assignable error for years. | Table |
| 2026-08-24 | TypeScript | `a < b` is a compile error (TS2365) when `a`/`b` are `number \| string` — but old Table sort comparators compared `any` (untyped accessor results), so the bug compiled and mis-sorted mixed columns. A type-safe comparator needs explicit branches: both-numeric → `a - b`, both-string → `localeCompare`/`<`, mixed → fall back to one coercion (`String(a) < String(b)`, matching JS's old `<` behaviour on `any`). Precompute per-row key values once (`data.map` → `{ row, key }`) instead of re-running the accessor inside the comparator — the old O(n·log n) calls also hit `indexOf` per comparison. | Table |
| 2026-08-24 | React / Vue | Table settings persistence restores only at **mount with the key present**: `storedSettings` is a `useMemo` over the key, and every `useState` initializer runs once — so a `storageKey` that appears mid-mount (user flipping a "persist" toggle) decodes the snapshot but never re-seeds the live state; the table keeps its fresh state and only starts *writing*. A demo that wants cross-reload restore must default the key to present (persist ON) rather than hoping a toggle restores it. Restore was verified end-to-end in the browser (hide column → reload → column hidden; the unit test "restores stored column visibility on mount" covers the mount path). | Table |
| 2026-08-24 | Type Migration | When a prop's value domain narrows (Table's `variant` 5 local values → the 8-value panel `SurfaceVariant` family; `tone` semantic labels → `TrueColor`), audit every *consumer's* option lists, not just the component: both UxDemo demos carried `tableToneOptions` with `info`/`success`/`danger`/`warning`/`brand` — invalid `TrueColor`s that the old React table already mis-rendered (template literal built `bg-info-50`, a class that doesn't exist, so the header silently lost its fill) and that only looked fine because the Vue switch had a `default`/`pink` case. New maps fall back to neutral, so the failure is *quieter*, not louder. Kept the semantic labels (Info/Success/Danger/Warning/Accent) but pointed them at real palette values (`blue`/`emerald`/`rose`/`amber`/`violet`); the kit-docs playground uses the derived `trueColorOptions` instead. | Table / Theme |
| 2026-08-24 | Cross-kit | The same component, two default prop values per framework. React `AccessMatrix` defaulted `variant="outlined"` while its Vue twin defaulted `variant:"default"`, so a call site passing no variant rendered an outlined panel in React and a flat default in Vue — invisible until the two were placed side by side. When porting (or auditing) a component, diff the `withDefaults` / default-arg tables between the kits, not just the prop names. | AccessMatrix |
| 2026-08-24 | Process | A prop named in a memo's dependency array is not the prop reaching the output. React `AccessMatrix` destructured `stickyBackground` and listed it in the `columns` `useMemo` deps, so the source *looked* wired (and grepping the name found a hit) — but the value was never assigned to the resource column's `stickyBackground` field, so sticky cells fell back to the white default. The dead-prop grep (see Textarea/AppDivider/CustomIcon/Loader) finds the *name*; you must also trace it to the element or field it is supposed to configure. | AccessMatrix |
| 2026-08-24 | Carousel / React | The physical shift direction (track moves left for "next" in horizontal) is NOT the same as the page index direction (page number increases for "next"). Using the physical direction as the page index delta (`safePage + dir` where `dir` is the physical direction) causes the carousel to go backward or not move at all when clamping. The fix: decouple the physical direction from the page index direction — always advance the page index forward for "next" and backward for "prev", regardless of the physical shift direction. | Carousel |
| 2026-08-24 | Carousel / React | In controlled mode (the `page` prop is set), user interactions should NOT move the track — the parent drives the track via the `page` prop. The navigation buttons and indicators should only report the desired page via `onPageChange`, and the track should only move when the `page` prop changes (via an effect that re-anchors the physical position). If the track moves on user interaction in controlled mode, it desyncs from the logical page, and the parent's next update will cause a jump. | Carousel |
| 2026-08-24 | Carousel / Theme | Five components (Slider, Rating, AppDivider, Stepper, Tabs) each declared their own orientation constant ("horizontal" | "vertical"). Promoted to a shared `ORIENTATIONS` constant in `common/theme/Theme.ts` and rewired all five to use it. This prevents future drift if a new orientation is added and gives the docs a single source of truth. | Theme / Carousel |
| 2026-08-24 | Carousel / a11y | The carousel root is a `role="region"` which MUST have an accessible name (an unnamed region is an a11y violation — screen readers announce "region" with no context). The `aria-label` prop provides this name (default "Carousel"). PrimeVue's carousel region is unnamed; this is an intentional improvement. | Carousel |
| 2026-08-24 | Carousel / circular | The circular wrap uses a two-phase approach: (1) animate to the clone position (head clones for forward wrap, tail clones for backward wrap) so the user sees continuous motion, (2) after the animation completes (TRANSITION_MS + 50ms), snap without animation to the real position of the wrapped page. The snap is invisible because the clones show identical content to the real items at the target page. A newer navigation (any navId bump) supersedes the pending snap, so rapid navigation doesn't cause a visible jump. | Carousel |
| 2026-08-24 | Carousel / autoplay | Autoplay implies circular mode (there's no "end" to stop at in a non-circular carousel). When `autoplayInterval > 0`, the carousel must be circular, otherwise the autoplay would stall at the last page. Any manual navigation (click, swipe, or dot click) pauses the autoplay permanently for the component's lifetime (matching PrimeVue's behaviour). | Carousel |
| 2026-08-24 | CSS layout / React | A percentage (`width: N%` / `height: N%` / `flex: 0 0 N%` / `h-full`) only resolves against a container that has a **determinate** size on that axis. A flex container whose height (or width) is auto sizes to its content, so percentage children of it resolve to 0 / content — and the failure is silent in jsdom (no layout engine) while the browser paints an empty track. Hit twice in one week: Carousel vertical (track had no height, so `flex: 0 0 ${100/nv}%` items sized to content and the first "page" showed everything, then empty space) and MeterGroup horizontal (inner flex row had no height, so `h-full` segments collapsed to 0px — labels and markers were correct, only the fill was invisible). Rule: every axis a child percentages against needs an explicit size on the container (`h-full w-full` on the inner track, `height: 100%` inline). Unit tests can't catch this (jsdom) — assert the structural contract (the inner container carries `h-full`) and verify the paint in a real browser. | Carousel / MeterGroup |
| 2026-08-24 | React / child introspection | React 19 elements carry their identity in **`$$typeof`** (double dollar), not `$typeof` — so `("$typeof" in child)` silently matches nothing and every "is this a React element" gate misclassifies (the chart root routed all children into the SVG plot layer because its overlay/plot split relied on the single-dollar check). Two related traps hit while building the chart compound API: (1) **fragments stay opaque in React 19** — neither `Array#flat(Infinity)` nor `Children.toArray` descends into `<>…</>` (verified: a `[title, fragment, yAxis]` children array stays length 3), so any component that inspects children (chart summarizer + split loop) needs a recursive flattener that special-cases `el.type === Fragment`; (2) **shared-data multi-series**: several `<Chart.Line data={sameArray}>` children all resolve the first descriptor when matched by data-identity — the root stamps each series element with its own element object (`cloneElement(c, { __chartSeriesToken: c })`) and components look their state up through a `seriesTokens` map (token > explicit id > data identity). Also: a canvas renderer still has to **mount** the plot children (they render `null` but their effects register the draw functions — a `<canvas/>`-only branch registers zero draw fns and paints an empty canvas), and an effect that calls a redraw/nonce setter must take **referentially stable** deps (memoized geometry, not a fresh object per render) or it re-renders forever. | Chart (React) |
| 2026-08-24 | TypeScript / monorepo | The demo's `tsc -p demo` program compiles the aliased kit source inside the demo's own program, which pulls a **second `@types/react`** (demo's node_modules) alongside the kit's — so any UMD `React.X` type (`React.Ref`, `React.PointerEvent`, …) in a chart file typechecked against the kit's instance collides with demo-React element types ("Two different types with this name exist…", `VoidOrUndefinedOnly`). Fix: import every React type explicitly from `"react"` in kit files the demo compiles. Same environment: `tsc` from the repo root fails EROFS (read-only outside the workspace) — always `cd react` first; and the demo dev server (`vite --port`) survives across sessions, so a "fresh" page can serve **stale transforms** from mid-edit file states (signature: a `ReferenceError: Children is not defined` in a module that no longer references Children) — verify a fresh transform (or restart the server on another port) before chasing ghosts. | Chart (React + demo) |
| 2026-08-25 | React | A component that spreads `...rest` onto a child **swallows the caller's `children`**: JSX children are passed as the *third* argument of the `jsx()` call, which beats `children` inside a spread prop — so `<Panel {...rest}><ownWrapper/></Panel>` silently renders `ownWrapper` and drops whatever `children` the caller passed, with no error and no way for a unit test to tell (assert the caller's content *renders*, not just that the component mounts). StatCard hit it: its inner label/value/trend wrapper is the JSX children, so any free-form content passed by a caller vanished (a "Build pipeline" card showed its label but not the spinner inside it). Fix: destructure `children` explicitly and render it in the intended slot. Same trap in reverse — an explicit `children` prop written *before* `{...rest}` is overwritten by the spread; order matters in both directions. | StatCard / ProgressSpinner |
| 2026-08-25 | Build / CSS | `npm run build` in `react/` is **tsup only** — it writes `dist/index.css` as a tiny per-component-CSS stub (~554 B), and the step that regenerates the real Tailwind-processed file can fail on a sandboxed network (EROFS fetching `@tailwindcss/cli`), leaving the stub in place. The demos `@import "../../dist/index.css"`, so one bad tsup run silently unstyled *every* kit control (signature: all buttons/panels lose utilities while the page still loads). Recovery is offline and deterministic: `cd react && ../vue/node_modules/.bin/tailwindcss -i ./src/styles.css -o ./dist/index.css` (Tailwind 4.3.1, CSS-first, no config; the `@source`/safelist directives in `src/styles.css` carry the dynamic classes) → ~1.1 MB output. Rule: after any kit build, check `wc -c dist/index.css` (sanity ≈ 1 MB) and grep a known utility before shipping; `dist/index.css` is an untracked local artifact, so the rebuild is a local step, never a commit. | Build / demo |
| 2026-08-25 | Vite / dev server | A long-lived `vite` dev server (surviving across sessions) can serve a **stale transform** of a source file even though the file on disk is correct — the running process's in-memory transform cache predates the edit and a fresh browser load just fetches the stale cached module (signatures: the *served* module has your change — verify with `curl http://localhost:PORT/@fs/<abs-path>` — but the DOM renders the old behavior; module marker `console.log`s at the top of the file still fire because the *entry* re-transforms while the cached child module doesn't). The chart `legendPosition` bug hid this way for a long debug session: `summarizeChildren` returned an object missing the whole `legendPosition` key (19 vs 20 keys). Cure: touch/re-save the suspect file (bumps mtime → Vite re-transforms) or restart the dev server; always `curl` the served `@fs` module to compare served-vs-disk before concluding the code is wrong. **Update (2026-08-25, round 2): a touch/content append can FAIL to invalidate — one session served an intermediate edit snapshot (had earlier-session identifiers, lacked later ones) across multiple file changes; only killing + restarting the dev server (`job_kill` + fresh `vite --port 5176`) recovered. When the served-vs-disk gap persists after a content change, restart immediately instead of probing further.** | Chart (Vite) |
| 2026-08-25 | Design | The "a Panel with extras" rework is now the kit's standing pattern — FormSection, TimelinePanel, CollapsibleHelpText and Accordion all delegate the card shell to the kit's own `Panel` (`padding="none"`, `scrollable={false}` for row-based surfaces) instead of re-implementing border/fill/shadow. Rows own their inset via `getSurfacePaddingClass`/`paddingStyles` plus `rounded-[inherit]` on the trigger. A hand-rolled `<section>` with its own surface classes is the bug, not a style choice. | Accordion |
| 2026-08-25 | Cross-kit | The Vue kit has no `SurfaceProvider`, so a React component that reads its surface copy via `useSurfaceText()` does not port 1:1. The Vue twin calls `getSurfaceTextTokens(variant)` directly from the shared theme — the same call `Panel` makes internally — with the *resolved* variant (`props.variant ?? "elevated"`), so body copy matches the surface actually rendered (high-contrast on glass, neutral on solid). Never hardcode a solid-surface colour set in a body that can sit on a glass variant. | Accordion (Vue) |
| 2026-08-25 | A11y | Accordion headers form one roving-focus disclosure group: ArrowUp/ArrowLeft → previous header, ArrowDown/ArrowRight → next, Home/End → first/last, wrapping and skipping disabled rows; Enter/Space toggle. The header keydown needs the `event.target !== event.currentTarget` guard (keys are not `stopPropagation`'d the way row-action clicks are), and every `id`/`aria-controls` pair comes from `useId` per instance. Collapsed regions are `inert` + `aria-hidden`, not `hidden`, so the grid-rows transition still runs. | Accordion |
| 2026-08-25 | Process | Byte-grep a generated file for the exact exported identifiers it names: a single-character transposition (`TrueColor` → `TureColor`) landing in a string literal survives `tsc` (string contents are not typechecked) and renders wrong user-facing copy with zero errors anywhere. After writing a file that references a kit type, verify with grep — the real spelling present, the typo absent. | kit-docs / Accordion |
| 2026-08-25 | Design | Geometry that can be *computed* should never be *measured*. `ConnectionFlow` derived every connector and bypass arc from `getBoundingClientRect()` inside a `ResizeObserver`, so an edge could only exist after a paint, needed a second paint to appear, and was re-measured on every resize — and the same `buildGroups()` ran three times per render from one input, so the groups, the skipped set and the arcs could disagree if any copy were edited. A pure `layout(nodes) → {nodes, edges}` in `common/` replaced all of it: no DOM, no framework, one grouping pass, consumed by both kits and both renderers. | ConnectionFlow |
| 2026-08-25 | Design | Put the engine in `common/` and a port stops being a rewrite. The model, layout, canvas painter and tone resolution went to `common/connectionFlow/`; the React port was then three thin components over the identical engine, and the 26 engine tests are the same file in both kits. The measure of the split is that the second kit needed no new logic at all. | ConnectionFlow |
| 2026-08-25 | Tailwind | Tailwind v4 publishes every palette entry as a CSS variable, which is how a *canvas* stays on-theme: `getComputedStyle(root).getPropertyValue("--color-red-500")` gives a 2D context the same colour the DOM beside it uses. Cache it — the painter asks per frame and each read is a layout read. This replaced a hand-written 21-tone × 10-value hex table that had drifted three ways at once: `pink` was present but is not a `TrueColor`, `neutral` was *absent* and only worked by falling through to a separate constant, and `slate` was silently remapped to `neutral` by a 21-branch switch in which every other branch returned its own input. | ConnectionFlow |
| 2026-08-25 | A11y | A canvas has no elements, so a screen reader and a keyboard see nothing at all. Rendering everything on canvas is a legitimate choice for a large graph, but it has to ship with a parallel DOM layer — real `<button>`s positioned over their painted counterparts, transparent until focused — or the component is unusable without a mouse. Draw the pixels; keep the semantics. | ConnectionFlow |
| 2026-08-25 | CSS | The kit's dark mode is `@custom-variant dark (&:where(.dark, .dark *))` — the `.dark` class and nothing else. A canvas painter that chose its palette from `prefers-color-scheme` therefore painted its *dark* colours on a page the rest of the kit was rendering light. When a component picks colour values rather than classes, its scheme test must be the same test the stylesheet makes. | ConnectionFlow |
| 2026-08-25 | Design | A fan-out produces one edge per source×target pair, all sharing one connector config — so a label on that config was drawn once per lane, stacked on itself into unreadable mush. Anything a config contributes *once* (a label, a midpoint icon) must be claimed by the first edge of the fan, not copied to every edge. | ConnectionFlow |
| 2026-08-25 | Vue | The template compiler treats `@keydown="factory(item, idx)"` as a fire-and-forget inline statement: it evaluates the call and **throws away the returned handler**, so a per-item closure-factory keydown never runs and the whole keyboard path is a silent no-op. A plain `@click="fn(a, b)"` works because the statement's side effect *is* the handler. Pass a direct function reference and get the per-item data from a `data-*` attribute on the event target instead. React has no equivalent trap — a JSX `onKeyDown={() => f(a,b)}` is a real closure. | Stepper (Vue) |
| 2026-08-25 | A11y | A stepper is one roving-focus tab stop per step, not per region. The node is the `<button>`; the title/body grid is a pointer-only `div`. Arrows/Home/End move focus between nodes without activating (APG disclosure pattern), Enter/Space activate via the native button, and the active node carries `aria-current="step"`. The keydown needs the `event.target !== event.currentTarget` guard so a key on a step *action* doesn't also move focus. | Stepper |
| 2026-08-25 | Design | A connector segment's fill is positional, and the two halves fill for different reasons: the *left* half fills when the **previous** step is complete, the *right* half when **this** step is complete. Merging them into one class computed from `(showLeft ? prevCompleted : completed)` silently fills the active step's right connector one step early. Keep `leftConnector`/`rightConnector`/`segment` separate, each on its own predicate. | Stepper |
| 2026-08-25 | Tailwind | The stepper's per-tone palette is built in template literals, so the source scanner never sees the interpolated candidates: before a dedicated generator section, `dark:bg-{c}-600/60` (completed fill), `dark:bg-{c}-700/40` (connector base), `dark:border-{c}-700/60` (pending border) and `bg-{c}-100/60` (progress track) existed for **0 of 21** tones — dark-mode completed nodes had no fill, connectors were invisible, pending nodes had no border. Emitted from `generate-safelist.mjs`; verified all 4 shapes × 21 tones in both `dist/index.css`. | generate-safelist.mjs / Stepper |
| 2026-08-25 | A11y | White on a `{color}-600` fill fails AA for most tones (2.94:1 on emerald's siblings), and the old pending copy `{color}-500` measured 2.1:1. Stepper nodes now step the active fill one shade out — `bg-{c}-700` under `text-white`, `dark:bg-{c}-400` under `text-{c}-950` — and pending uses the high-contrast `{c}-700`/`dark:{c}-300` pair. An error node is semantic, not tone-driven: always rose `-700`/`-400`. | Stepper / Theme |
| 2026-08-26 | Design | Anything with its own routing code is an edge style waiting to be forgotten. `ConnectionFlow` grew a bespoke point-list per edge kind — a mid-X elbow for the track, a hard-coded three-point L for children, a four-point lift for bypasses — so `edgeStyle: "curved"` curved the track and left every child edge a square elbow while the bypass ignored the style entirely. Replaced by one model: a **port** (a point on a border plus the outward normal a line must leave in) and a **router** that turns any port pair into a path in the requested style. A new style is one branch, and every edge in the graph gets it at once. | ConnectionFlow |
| 2026-08-26 | Design | Choose connection points from geometry, not from the edge's *kind*. `selectSides()` compares the gaps between two boxes on each axis and puts the ports on the facing sides — which is what makes a child edge leave its parent's bottom and a track edge leave its right, with no special case for either. Port-picking that branches on "is this a child edge?" is the same hard-coding one level up. | ConnectionFlow |
| 2026-08-26 | Design | A bypass belongs to the *columns* it spans, not to the node pairs. Routing it per source×target drew the identical arc N×M times stacked on itself, and each copy started at its own card's top — so a lane below the first had its line cross the card above it. One arc per skipped run, routed between column bounding boxes and lifted clear of the tallest thing in the way. | ConnectionFlow |
| 2026-08-26 | Design | A `via` waypoint must *pin* a control point, not offset from it. Adding the port normal on top of an explicit `via` sent a curved bypass `strength` px beyond the clearance it had already been given — far enough to leave the frame and take its label with it. | ConnectionFlow |
| 2026-08-26 | Design | Layout bounds have to cover the edges, not just the nodes. A bypass travels *above* the cards, so bounds measured from nodes alone described a box the arc did not fit in — and `fitToViewport`, which trusts those numbers, then scaled the graph so the arc sat outside the viewport. The layout reports a negative `offsetX/offsetY` overhang and the fit shifts by it. | ConnectionFlow |
 | 2026-08-26 | Design | Emit the edge as a path string, not a polyline, and let the travelling dots follow that same string. Two renderers deriving their own `d` from a shared point list is two chances to disagree — and rounded corners drawn as a stroke over square waypoints put the dots on a visibly different route from the line they sit on. | ConnectionFlow |
 | 2026-08-26 | CSS | In a gapped flex row of equal cells, an absolute connector positioned against its *own* cell edge lands one gap (8px) short of the neighbouring node — the line visibly floats away from it (worst in right/left align, subtly in center). Position the span against the **node edge**, not the cell edge, and bridge the inter-cell gap with a negative offset equal to the row gap (`gap-2` → `left: -8px`, width `+8px`). Same trap vertically: a measured segment between node *centers* drawn from `top: nodeRadius` runs behind the next circle and shows through a transparent pending node — start at `top: 2r` with `height: segment - 2r` so the line stops at the circle edge. Bonus: an in-flow flex segment inside the cell is not free — it shifts the node off its cell edge/center (the line then misses the node by the segment's width/2), so keep the node the cell's only in-flow child and draw every connector line as an absolute span. | Stepper |
| 2026-08-26 | Design | An endpoint marker belongs to the *port*, not to the edge. Each edge drawing its own two circles meant a three-way fan-out stamped three identical markers on one spot — which the path highlight then dimmed three times over, so a "dimmed" terminal came out darker than a lit one. Terminals are now layout output, deduplicated by position, carrying the list of edges that meet there. | ConnectionFlow |
| 2026-08-26 | Design | Choose the sides of an edge once per *column pair*, not per node pair. Per pair, a tall parallel column put the far lane further below the source than the next column was to its right, so `selectSides` sent that one edge out of the source's bottom while its siblings left the right — one card, two terminals, for what is a single fan. The relationship is between the columns; the lanes only pick where along the shared side they attach. | ConnectionFlow |
| 2026-08-26 | Design | To draw a marker on a line's endpoint, trim the line — do not cover it. Filling the marker with `dark:fill-neutral-900` to hide the stub underneath meant guessing what was painted behind it; against `Panel`'s `neutral-900/80` over a slate page it read as a faint disc. Trimming the route along the port normal needs no fill at all, is right on any surface (card, panel, glass), and — because the travelling dots follow the same path string — stops the dots sliding under the card too. | ConnectionFlow |
| 2026-08-26 | Design | A terminal is the card *bulging*, not a marker laid on top of it. Two attempts got this wrong before the shape was right: a full ring in the tone read as a disc stuck to the side of the card, and half a ring drawn over the border still left the straight border running across it. The answer is that the node's silhouette is **one path** — a rounded rectangle that detours around each of its ports — so the bulge inherits the card's fill and nothing crosses it. Which means a CSS border cannot express it: the card is painted as an SVG path and the DOM element above it carries only content, hover and selection. When a component's outline depends on where things attach to it, the outline is geometry and belongs with the geometry. | ConnectionFlow |
| 2026-08-26 | Design | Tighten the corner rather than dropping the feature. A child port sits close to the bottom-left corner by design, so its bulge collides with the corner radius at larger ring sizes. Shrinking the corner just enough to make room is invisible; a terminal that appears at some sizes and not others is not. | ConnectionFlow |
| 2026-08-26 | Tailwind | An SVG `stroke`/`fill` attribute cannot carry a `dark:` variant, so any SVG that has to follow the colour scheme must be painted with classes and the tones safelisted (`stroke-{COLOR}-200`, `dark:fill-{COLOR}-400`, …). `var(--color-{tone}-300)` is scheme-blind: it was a quiet line on white and a glaring one on near-black. | ConnectionFlow |
| 2026-08-26 | Tailwind | The React demo imports the kit's **built** `dist/index.css`, so a new safelist entry does not reach the demo until `npm run build` runs in `react/`. Half an hour went into a "class not applying" hunt whose answer was a stale artefact — `npx @tailwindcss/cli -i src/styles.css -o /tmp/x.css` and grepping for the class settles source-vs-artefact in one command. | Build |
| 2026-08-26 | Design | Bounds have to cover the markers as well as the lines. A ring straddles the border, so half of it hangs outside the box its node reported, and `fit` clipped the outer half of every terminal on the leftmost and topmost cards. | ConnectionFlow |
| 2026-08-26 | Design | Props that are declared but never read are worse than missing ones. `ringSize`, `halfRing` and `showLine` sat on the connector config through two rewrites; `showLine` was live on the neighbouring `TreeView`, which is exactly why nobody noticed this copy did nothing. Deleted two and made the third real. | ConnectionFlow |
| 2026-08-26 | Testing | jsdom's CSSOM silently mis-signs `calc()` with 3+ px terms: `calc(100% - 40px - 16px + 8px)` comes back as `calc(100% + 32px)` (two-term calcs fold fine). When a component builds `calc(100% <offset>)` from several constants, fold the offset in JS first and emit a single-term calc — real browsers render it identically, and the tests stop asserting nonsense. Symptom: geometry tests failing with the *sign flipped*, not the magnitude off. | Stepper |
| 2026-08-26 | Design | Routing and corner treatment are separate concerns. `straight` was implemented as "a direct diagonal between the two ports", which meant it ignored the bypass clearance entirely and cut a shallow line straight across the very cards it was supposed to avoid. All three styles now produce the same waypoints and differ only in the radius handed to the corner builder — 0, the layout's, or unbounded. One route, three finishes. | ConnectionFlow |
| 2026-08-26 | Design | The turn in a fan belongs to the gap between the columns, not to each node pair. Computing it per pair put a wide card's elbow at a different x from its narrower sibling's, so a single branch point in the graph was drawn as several stepped ones. Measuring the spine once from the column boxes and passing it to every edge in the fan is what produces the gathered GitHub-Actions look. | ConnectionFlow |
| 2026-08-26 | Design | Captions need a pass of their own over the whole edge layer. Drawn inside each edge's group, a label was covered by the *next* edge's line — and in a fan the shared spine is a different edge from the one carrying the label. Related: anchor a caption to the middle of the route's longest straight run, not to halfway along the route; a route's midpoint has nothing to do with where there is room to write. | ConnectionFlow |
| 2026-08-26 | Gotcha | `CustomIcon` falls back to a letter badge for a name that is not in the registry, so a wrong icon name renders as a tidy grey "S" instead of failing. Two demo flows shipped with `Server` and `Monitor` before anyone looked closely. Check `IconName` before writing a sample. | Icons |
| 2026-08-26 | Design | When a special case exists to dodge a rendering artefact, fix the artefact — don't keep the special case. The bypass was collapsed to a single arc between column bounding boxes because the per-lane version anchored each arc to its own card's *top*, so a lower lane's riser cut through the card above it. The collapse traded a cosmetic bug for a functional one: every lane but the first had no edge at all, so `tracePathTo` reported no ancestry when you hovered one. Leaving from the *right* port like every other edge and rising outside the card removes the artefact, and the whole bypass branch — its own port selection, its own state and animation handling, ~45 duplicated lines — deletes with it. | ConnectionFlow |
| 2026-08-26 | Design | A waypoint hint should name the *axis* it turns on, not just the position. Port orientation alone can only send two side-by-side cards through a vertical turn, but a bypass leaves sideways like any other edge and then turns *upward*. Letting `via.y` mean "turn on y" is what let the bypass become an ordinary fan with its shared line on the other axis. | ConnectionFlow |
| 2026-08-26 | Gotcha | Per-element opacity does not dim overlapping strokes. A fan's lines coincide on the run they share, and six strokes at `opacity: 0.22` composite back to ~0.75 — so the "dimmed" spine came out barely darker than a lit one. Put the dimmed set in one group with one opacity: it composites once, and it lands them behind the lit set where they belong. | ConnectionFlow |
| 2026-08-26 | Gotcha | Anything spaced per edge multiplies on a shared run. Travelling dots at a fixed spacing turned a six-line fan's shared segment into a solid beaded line. Dividing the spacing by the fan size puts one stream's worth of dots on the shared run between them. | ConnectionFlow |
| 2026-08-26 | Design | "Consecutive X form one group" quietly forbids two adjacent groups. `buildColumns` merged every run of `parallel` nodes, so three lanes feeding two became one column of five — there was no way to express the shape at all, and the demo silently rendered the wrong graph rather than failing. A `group` key that ends the run fixes it, and nodes that set nothing keep the old behaviour exactly. | ConnectionFlow |
| 2026-08-26 | Design | A component that draws surfaces should take the kit's surface variants, painted from the kit's own shade table. The node card had one hand-picked fill/border pair while every other surface took `getPanelToneStyles` — so a flow dropped into a page of Panels was the one thing that looked different. The SVG twins are a mechanical transform of the same strings (`bg-` → `fill-`, `border-` → `stroke-`), which also means they cannot drift. `backdrop-filter` is not honoured on an SVG shape, so the glass variants keep the translucent fill and light rim without the blur — worth stating rather than pretending. | ConnectionFlow |
| 2026-08-26 | Design | Let the domain word carry the presentation, not the other way round. A flow already knows a step succeeded or failed; making the caller translate that into a tone at every site is how one demo ends up with `red` on one card and `rose` on the next. `status` picks the tone, the glyph, and the `active`/`skipped` flags, with an explicit `tone` still winning — a default, not a constraint. And it needs a glyph: `pending` and `skipped` share a tone outright, so colour cannot be the only difference. | ConnectionFlow |
| 2026-08-26 | Design | A pure layout forces an honest split between measurable content and arbitrary content. `ConnectionFlow` computes card heights without touching the DOM, because the silhouette, the ports, the routes and `fit` all need geometry before the first paint. So a card body is either a list of known parts (measured arithmetically) or a caller-supplied template (which must declare its own height and scroll inside it). Trying to have one mechanism do both is how a pure layout starts measuring. | ConnectionFlow |
| 2026-08-26 | Gotcha | A metrics table nothing reads is worse than none. `NODE_METRICS` declared `padding`, `title` and `body` per size while the renderers hardcoded `padding: 10`, `text-[13px]` and `text-[11px]` — so `size` changed the box and nothing inside it, and the table looked like the answer while being decorative. Harmless until something had to *measure*; then it is the bug. | ConnectionFlow |
| 2026-08-26 | Design | Zoom the body with one transform, not by scaling every property. Multiplying each font size, gap and bar height by the zoom leaves whatever you forgot at a fixed size — and the progress bar's height came from a Tailwind class that could not be scaled at all. Rendering the body at natural size inside a `transform: scale()` wrapper makes the DOM height equal the measured height at any zoom, which is the invariant the whole feature rests on. | ConnectionFlow |
| 2026-08-26 | Design | State that changes geometry belongs to the layout. Expanding a card's item list changes its height, and therefore its ports, its silhouette and every route touching it — so the expanded set is an input to `layoutConnectionFlow`, not state the renderer keeps. The corollary is a trap: the "fit on load" effect keyed on the layout, so expanding one card refitted and slid the whole graph out from under the pointer that opened it. Key it on the node set. | ConnectionFlow |
| 2026-08-26 | Design | Decide once, in shared code, when two frameworks render the same body. Every drift bug in this component came from React and Vue each deciding something. The glyph rule (spinner while running, icon back at 100%), whether the list reserves a glyph column, which rows are visible, and an item's tone are all helpers in `common/`; the two renderers only map over the answers. | ConnectionFlow |
| 2026-08-26 | Gotcha | `setPointerCapture` on a pan surface silently kills every control inside it. Capture redirects all later pointer events — `pointerup` included — to the capturing element, so a press that started on a button never completes a click there. The zoom toolbar and the "show more" row did nothing at all, while the scroll wheel worked fine, which is exactly the shape of the symptom: anything driven by `click` is dead, anything driven by `wheel` or `pointermove` is not. Bail out of the pan when the press starts on `button, a, input, select, textarea, [data-no-pan]`. | ConnectionFlow |
| 2026-08-26 | Design | A pan-only canvas hides half its content from anyone who does not know to drag. Sizing an inner canvas to the content and letting the viewport scroll natively gives real scrollbars, keyboard scrolling and touch scrolling for free, and turns "pan" into setting `scrollLeft` — less code than tracking an offset. Zoom then has to adjust the scroll *after* the canvas re-sizes: setting `scrollLeft` before the content grows just clamps against the old extent. | ConnectionFlow |
| 2026-08-26 | Gotcha | Two nested scroll containers means the outer one wins. `Panel`'s body is `overflow-auto` unless told otherwise, so a component that manages its own scrolling has to pass `scrollable={false}` — otherwise the gesture is taken by the wrapper and the inner viewport never scrolls. Worth checking any time a scrolling component is dropped inside a surface. | Panel |
| 2026-08-26 | Design | Fitting a graph to its frame is the wrong default once the frame scrolls. Fit shrinks a tall flow into a short frame until nothing is readable; opening at 100% with scrollbars keeps it legible and reachable. Fit stays as a control and as an opt-in for illustrations, where showing the whole shape *is* the point. | ConnectionFlow |
| 2026-08-26 | Design | A component that needs a header richer than `Panel`'s should build its own, not fight the wrapper. `Panel`'s header carries no icon chip and no progress, and `variant="plain"` renders no Panel at all — so a header delegated to it would exist in one variant and vanish in another. `WorkflowTracker` reached the same conclusion; `ConnectionFlow` now owns its header and stops passing `title`/`subtitle`/`loading` through. | ConnectionFlow |
| 2026-08-26 | Design | Reuse the rule, not just the look. The flow header's spinner takes the icon's place and hands it back at 100% — the same `headerGlyph` / `itemGlyph` shape an item row already follows, and it reserves the slot even with no icon behind it so the title cannot step sideways at completion. Two similar behaviours written twice become two different behaviours; one shared rule stays one idea. | ConnectionFlow |
| 2026-08-26 | Design | A derived aggregate goes stale when the model grows. The flow's percentage was the mean of the nodes' `progress`, which silently stopped counting anything once cards could be built from `items` — those have no `progress` of their own. `nodeProgress` now falls back to the mean of a card's items, and callers can state the total outright, which a pipeline usually knows better than the average of its cards does. | ConnectionFlow |
| 2026-08-26 | Gotcha | `justify-between` with one child aligns it to the *start*. `Progress` with `showValue` and no `label` stranded a lone percentage on the left of the row instead of over the end of the bar it describes. Any flex row whose children are conditional needs its justification to be conditional too. | Progress |
| 2026-08-26 | Design | A loading state that collapses the frame is worse than none — the layout jumps when the data lands. Of the three loaders only `skeleton` holds the card's shape, which is why it is the default; and the header keeps its own placeholder in every mode, so the frame's height never depends on which loader was picked. | ConnectionFlow |
| 2026-08-26 | Design | Animate at a constant *speed*, not a constant duration. Every edge used `dur="2.4s"` whatever its length, so a short track hop crawled while a long bypass arc raced — the two read as unrelated animations rather than as one flow. Deriving the duration from the route's own length (`length / speed`) is what makes a graph of mixed edge lengths look like one system. | ConnectionFlow |
| 2026-08-26 | Design | A rhythm is a property of the group, not of its members. Sizing each dot's cycle from its own route let a round-robin containing one long edge fall out of step with itself. The cycle is sized to the *longest* route in the group, so every edge shares a period and every dot still moves at the same speed — the emitter just waits for its furthest target. The layout knows the group, so it carries the span. | ConnectionFlow |
| 2026-08-26 | Gotcha | SMIL repeats with a period equal to `dur`, so there is no gap between repeats. To release a dot and then pause, run the motion over the first fraction of a longer cycle with `keyPoints="0;1;1"` / `keyTimes="0;t;1"`, and switch opacity off at `t` with `calcMode="discrete"` — the dot parks at its destination, invisible, until its next turn. No JS, and the timing is inspectable in the DOM. | ConnectionFlow |
| 2026-08-26 | Gotcha | A headless browser does not advance SMIL under `--virtual-time-budget`, so sampling dot positions over time measures nothing. What is worth pinning is the timing handed to the animation — `dur`, `begin`, `keyTimes` — which is deterministic, readable from the DOM, and *is* the animation. | Testing |
| 2026-08-26 | Design | One surface decision, not two. Once the flow gained its own panel, `variant` (the frame) and `nodeVariant` (the cards) were two scales describing one thing, and every combination but "the same" looked like a mistake. A card sitting inside a panel is part of that panel: the cards now take the frame's variant and the per-node override is gone. A prop that exists only to be set to the same value as its neighbour is a prop worth deleting. | ConnectionFlow |
| 2026-08-26 | Vue | `withDefaults` casts an *absent* boolean prop to `false`, so a wrapper that re-declares another component's props has to name **every** inherited boolean just to leave it unset. `ApiErrorState` named five and missed two — `dashed` and `iconBackground` — so it silently switched off both of `EmptyState`'s defaults and the Vue kit rendered a different card from the React one, with no error anywhere. The durable guard is a test that renders the wrapper and the wrapped component with equivalent props and compares the markup: it fails the day a new boolean is added. | ApiErrorState |
| 2026-08-26 | Vue | A component that declares an `onX` prop **and** emits `x` has two paths that are not interchangeable. `EmptyState` only calls `emit("action")` — deliberately, since calling `props.onAction` as well fired it twice — but a parent binding `:on-action="fn"` from a template got nothing, while the same value passed through `mount({ props })` worked. Bind the event (`@action`), not the prop. The deeper smell is the dual declaration; worth removing from `EmptyState` when it is next touched. | EmptyState |
| 2026-08-26 | Design | Spread order decides which prop wins, and it is easy for two kits to land on opposite answers. `ApiErrorState` spread `...rest` *after* its own values in React and *before* them in Vue, so a caller-supplied `actionLabel` won in one kit and lost in the other. Destructure everything the component owns, resolve it explicitly (`caller ?? derived`), and put the spread first — then the precedence is written down instead of implied by ordering. | ApiErrorState |
| 2026-08-26 | Design | A wrapper that hardcodes what it wraps has no reason to exist beyond its defaults. `ApiErrorState` pinned `tone="rose"` and `icon="CloudOff"` and `Omit`ted both from its props, so a 403 had to be painted rose and drawn as a disconnected cloud. Turning them into ordinary props with kind-derived defaults keeps every convenience and removes the dead end — a default is a suggestion, an `Omit` is a wall. | ApiErrorState |
| 2026-08-26 | Design | A status set belongs in the theme, resolved once. `ALERT_INTENTS` already proved it: a failing call knows whether it was refused, throttled or unreachable, and every caller translating that into a tone *and* a glyph *and* two strings is how one screen says "Connection Error" for a 403. `API_ERROR_KIND_CONFIG` follows the same shape, and adds `retryable` — offering a retry for a failure the user cannot clear makes a dead end look like a bug. | Theme |
| 2026-08-26 | Design | A control that draws its own field cannot line up with the kit. `Combobox` drew a `border px-3 py-2 text-sm` box with a hand-written 21-tone map, no `size`, no `variant` and no validation status — so it could not match the `Input` or the `Button` beside it at any size. Rendering `Input` and adding only the popup gave it every entry variant, the whole size ladder, the focus ring and the validation treatment for free, and deleted ~180 lines. If a component's job is "a field plus something", render the field. | Combobox |
| 2026-08-26 | A11y | A listbox built from `<div onClick>` is invisible to a keyboard and to a screen reader alike. `Combobox` had no `role`, no `aria-expanded`, no `aria-activedescendant`, and no arrow/Enter/Escape handling at all — the options could only ever be reached with a mouse. The ARIA combobox pattern is not decoration on top of working behaviour; implementing it *is* the behaviour. | Combobox |
| 2026-08-26 | Gotcha | Committing a selection refocuses the field, and focus opens the list — so choosing an option re-opened the list it had just closed. Whether the focus event fires at all depends on where focus already was, so this works in a browser and fails in a test, or the reverse. A one-shot "skip the next focus-open" flag set at commit makes the intent explicit instead of relying on where the caret happened to be. | Combobox |
| 2026-08-26 | Gotcha | Select a row on `mousedown`, not `click`. The field's blur fires first otherwise, the list unmounts, and the click lands on nothing — the classic disappearing-dropdown bug. | Combobox |
| 2026-08-26 | Gotcha | `scrollIntoView` is not implemented in every environment a component tree renders in — JSDOM has no layout, so it is absent. An unguarded call throws where an optional call would merely fail to scroll. Optional-call any DOM API that is about presentation rather than correctness. | Testing |
| 2026-08-26 | Design | Two stacked affordances in one small field is a worse answer than one contextual affordance. `Combobox` nested its own `IconButton` inside `Input`'s `pointer-events-none` trailing slot — where it could not have been clicked at all. It now uses `Input`'s own trailing button, showing clear while there is something to clear and the caret otherwise, which also gets the kit's focus ring and hit area for free. | Combobox |
| 2026-08-26 | Design | A `switch` with a `default:` that returns nothing, inside a wrapper that renders regardless, produces an empty box rather than an error. `DynamicFormField` handled four of the six `CapsuleBlueprintValueType` members; `List` and `Map` fell through and drew a bordered card with nothing in it. Two fixes, not one: render the missing cases (the kit already had a key/value editor for `Map`), and make the wrapper conditional on there being something to wrap. | DynamicFormField |
| 2026-08-26 | Design | Hand-rolling a field shell per branch guarantees the branches drift. Label, required marker, hint and error were written out three times; the boolean branch had none of them, so a failed checkbox validated silently and the user saw no reason why. `FormField` exists precisely for this — one shell, and the association between label and control (`labelFor`) comes with it, which the hand-rolled `<label>` never had. | DynamicFormField |
| 2026-08-26 | Gotcha | When a domain type carries two spellings of the same flag, read both. `CapsuleBlueprintParameter` declares `required` *and* `is_required`; only `is_required` was consulted, so a blueprint using the other spelling silently rendered an optional field. Either accept both or narrow the type — reading one and ignoring the other is the worst of the three. | DynamicFormField |
| 2026-08-26 | Gotcha | A `<select>` with no empty option lands on its first entry, so an untouched optional parameter reports a value nobody chose. `Select` already takes a `placeholder` that seeds `value=""`; use it whenever the field is not required. | DynamicFormField |
| 2026-08-26 | Design | A component-local size union is still a bug when it is *only* in one kit. `Textarea` used `ControlSize` in React and a bespoke `"sm" \| "md" \| "lg"` in Vue, and `KeyValueArrayField` used the bespoke one in both — so the same component took different sizes depending on the framework. Widening to `ControlSize` is additive; the check is whether a caller can pass `xs` and get something sensible. | Theme |
| 2026-08-26 | Design | An accent prop that is `color` in one control and `tone` in twenty is a trap, because the wrong one is silently ignored. `Checkbox` had only `color`; a form written against the kit's usual `tone` fell back to blue with no warning. Every control now takes `tone` with `color` as the alias. | Checkbox |
| 2026-08-26 | Testing | A floating surface portaled to `document.body` (React `createPortal`, Vue `<Teleport to="body">`) lives outside the render tree, so tests must query `document`, not the wrapper. Worse, on a demo page `querySelectorAll('[role="dialog"]')` mixes your panels with OTHER components' dialogs — the SelectControl menus use `role="dialog"` too — so a panel is never identified by its index in the list; match on component-specific content (its tone accent class, `animate-pulse`, its copy) instead. VTU also does not reliably remove teleported nodes on unmount, so clear them in `beforeEach`/`afterEach`. | HelpButton |
| 2026-08-26 | Design | The hand-written 12-of-21 tone map was the bug and the safelist risk at once. Rebuilding the accent from `getPanelToneStyles(color)` fixed the coverage (the 9 missing tones were silently rendering neutral) AND meant no generator change: every class the band uses (`border-{c}-500`, `bg-{c}-50/80`, `text-{c}-700`) is a shape `generate-safelist.mjs` already emits for Panel. When a new surface is composed of an existing token getter's shapes, verify the safelist already covers them per tone before assuming a new pattern is needed. | HelpButton |
| 2026-08-26 | Design | A popover that hosts a `Panel` must make the Panel passive: `padding="none"` + `scrollable={false}`, with the scroll moved to an inner `max-h-[55vh]` region, because Panel's default padded `overflow-auto` body double-scrolls and fights the fixed positioning. The `fixed`/opacity/`pointer-events`/measure geometry live on the portal wrapper the trigger measures, not on the Panel. | HelpButton |
| 2026-08-26 | Gotcha | A playground toggle OR'd with the data it overrides can only ever turn the thing *on*. `is_required: required \|\| base.is_required` left the required marker in place on any parameter that already declared it, so the control looked broken for exactly the sample it was most likely to be tried on. An override control has to be authoritative, and seeded from — then resynced to — whatever it is overriding. | Demos |
| 2026-08-26 | Design | A hand-written per-colour gradient table is worse than the usual duplication problem: every entry can be wrong in its own way, and nobody re-reads 21 rows. `Hero`'s mapped `sky` to sky→**indigo**, `red` to red→**rose**, `lime` to lime→**green**, `cyan` to cyan→**blue** — a third of the tones painted a *different* tone than the one asked for, and the bug is invisible unless you render all 21 side by side. Derive the stops from the tone (`--color-{tone}-700` → `-800`) and the whole class of error is unrepresentable. | Hero |
| 2026-08-26 | A11y | A saturated fill that carries white copy has to sit at `-700` or darker in this kit. `Hero`'s gradient started at `-400`, where white measures 2.94:1 on yellow — it fails AA on roughly nine of the 21 tones, and every one of them looked fine to a glance because the *shape* was right. Pick the stop from the measured floor (white on `{c}-700` bottoms out at 4.93), not from what looks vivid. | Hero |
| 2026-08-26 | Design | `text-white` hardcoded on every variant is a bug waiting for the second variant. `Hero` only ever drew a gradient, so white copy was always right; the moment it renders `Panel` surfaces the same class puts white text on a white card. Read the surface's own text token (`useSurfaceText()`) instead of assuming the background. | Hero |
| 2026-08-26 | Testing | JSDOM normalises gradient CSS — `to bottom right` comes back as `right`, and hex stops come back as `rgb()` — so asserting on the `background-image` string you wrote will fail for reasons that have nothing to do with the component. Assert the computed `rgb()` form, or better, emit a stable `data-` hook (`data-variant`, `data-tone`) and assert on that. | Testing |
| 2026-08-26 | Gotcha | `$el` on a Vue component with more than one root node is the fragment's Text anchor, not an element — so `inputRef.value?.$el?.querySelector("input")` throws `querySelector is not a function` rather than returning null. `Combobox`'s commit path did exactly that, and Vitest reported it as an *unhandled error* instead of a failing test, because the throw escaped through a DOM event listener: the test asserting the commit "passed". Ask the child for what you need (`defineExpose({ el })` — `Input` already did) and assert on the observable effect (`document.activeElement`), which is what turns the silent unhandled error into a real failure. | Combobox |
| 2026-08-26 | Design | A wrapper element is not layout-neutral when the child's styling depends on its siblings. Giving `InfoRow` a surface variant tempted a `<div>` around the row — which would have made every row an only child, so `last:border-0` would match *all* of them and every hairline would vanish. The rule: before wrapping an existing root, grep its own classes for `last:`, `first:`, `odd:`, `peer-*` and `group-*`; each one is a dependency on the position it currently occupies. The fix is to keep the row as the root for its default variant and wrap only when it genuinely draws a surface. Verified by measuring `borderBottomWidth` per row (`1px, 1px, 0px`), not by looking at it. | InfoRow |
| 2026-08-26 | Gotcha | A template comment in a Vue SFC is a real DOM node, so a comment beside the root makes the component multi-root — which silently switches off attribute inheritance and makes `wrapper.element` resolve to the comment. Three tests failed on this at once (`class`, `id`, `aria-busy`) and every symptom pointed at the wrong cause. Explanatory notes about the root belong in `<script>`, never beside it in `<template>`. | Vue |
| 2026-08-26 | Gotcha | `inheritAttrs: false` on an internal child silently swallows whatever the parent forwards with `v-bind="attrs"`. `InfoRow` bound the caller's native attributes onto its content component, which had copied the parent's `inheritAttrs: false` out of habit — so `id`, `data-*` and every ARIA attribute reached nothing. Only the component that owns the *root* wants `inheritAttrs: false`. | Vue |
| 2026-08-26 | A11y | `opacity-0` hides an element from sight, not from the tab order. `InfoRow`'s copy button was revealed on `group-hover` alone, so a keyboard user tabbed onto a control they could not see — and there is no hover event coming to reveal it. Any hover-revealed control needs `focus-visible:` on the same property. The same omission made the truncation tooltip pointer-only; the shared `TooltipWrapper` now answers to focus as well as hover in both kits. | InfoRow |
| 2026-08-26 | Gotcha | Clipboard code that assumes the happy path fails in two entirely ordinary situations: `navigator.clipboard` is `undefined` outside a secure context (an unguarded `.writeText` throws `TypeError`), and the write *rejects* whenever the document is not focused (a `.then()` with no `.catch()` leaves an unhandled rejection). Both need a real failure state the user can see — silently doing nothing is the worst outcome, because the value looks copied. | InfoRow |
| 2026-08-26 | Gotcha | A `setTimeout` that resets a transient confirmation must be cleared on unmount, or it fires into a component that is gone — and the window is exactly as long as the confirmation (1.6s here), so a row that disappears just after a copy hits it every time. | InfoRow |
| 2026-08-26 | Design | Passing a utility to a shared primitive that already hardcodes that property is a §5.1 collision, not a customisation. `SkeletonBar` bakes in `h-3`, so `InfoRow`'s size-aware `h-2` sat beside it and emission order picked the winner — and `rounded` raced its `rounded-full` the same way. The fix is a `height` prop that *replaces* the default so only one class is ever present; a test asserting the placeholder animates is what surfaced it. | Panel |
| 2026-08-26 | Design | "Surface variants plus `plain`" was written out nine times across the two kits — `PanelVariant \| "plain"` seven times, `[...SURFACE_VARIANTS, "plain"]` twice — and only one of them exported a runtime list, so demos could not enumerate the rest. Promoted to `PLAIN_SURFACE_VARIANTS` in the shared theme. The test for whether a constant belongs in the theme is not "is it shared logic" but "has a second control already needed it". | Theme |
| 2026-08-26 | Gotcha | A caller-supplied `className` that sets a colour is a same-specificity collision with the component's own, so a *documented* override (`valueClassName="text-sky-500"`) works for some colours and silently does nothing for others, depending on emission order. `hasTextColor()` / `stripTextColor()` now let the component drop its own colour when the caller supplies one — and the regex keys on the digit run, so `text-sm`, `text-base` and `text-[11px]` are correctly not treated as colours. | Theme |
| 2026-08-26 | Gotcha | zsh does not word-split an unquoted variable the way bash does, so `for t in $TONES` iterates **once** with the whole string. A per-tone safelist check written that way reports every tone missing — the loop looks thorough and verifies nothing. Feed the list on stdin (`while read -r`) or split explicitly with `${=VAR}`. | Testing |
| 2026-08-26 | Design | A loader is part of the control's identity, not neutral chrome. `InfoRow`'s skeleton used a fixed `bg-black/10` and its spinner the muted text token, so a toned row loaded grey and then changed colour as the value landed. Both now derive from the row's `tone` (`bg-{c}-500/20 dark:bg-{c}-500/25`, `text-{c}-500 dark:text-{c}-400`) — shapes the safelist already emitted for all 21, so no generator change. When adding a tint to a shared primitive, give it a prop that *replaces* the default ink rather than passing a class that races it. | InfoRow |
| 2026-08-26 | Testing | A headless screenshot can lie about colour. Four of 21 tone-tinted bars rendered as their exact complement over a light background — orange as cyan, blue as yellow — and only inside a `Panel`'s compositing layer. `getComputedStyle` returned the correct `oklab(… / 0.2)` for all 21, an isolated control rendered all of them correctly, dark mode showed no fault at all, and the failing pixels had exactly one channel wrapped from ~254 to 0. That signature — a single near-saturated channel snapping to zero — is 8-bit overflow in the software rasterizer, not a CSS bug. Confirm a suspicious colour by measuring the computed value and by re-rendering it in isolation before changing correct code to chase it. | Testing |
| 2026-08-27 | Gotcha | A hand-written colour map and the safelist can be wrong *together*, which is why auditing the built CSS does not find it. `Picker`, `TagPicker` and `SplitView` each spelled `red` as **rose** and `green` as **emerald** — and because the literal strings in those files were also what Tailwind scanned, `ring-red-500/20` and `bg-green-900/20` had never been emitted at all. The stylesheet agreed with the bug. So the audit reads "red is missing" and looks like a safelist gap rather than a drifted map, and **generating the map is not enough** — the corrected tones render nothing until the shapes are added to the generator in the same pass. Always regenerate and re-verify per tone *after* replacing a literal map. | Theme |
| 2026-08-27 | Gotcha | A palette helper must be a pure function of its inputs. `getColorPalette` / `getColorPaletteNames` fell back to a **random** colour past the 21-colour spectrum, so a chart with more than 21 series repainted differently on every render — and any component calling the helper twice (once for the bar, once for the legend) got two different palettes for one dataset. Cycle the ordered list instead; "random" is never the right overflow behaviour for something that has to look the same twice. | Theme |
| 2026-08-27 | A11y | `opacity-0` and "no role" are the two ways a control disappears only for the people who most need it. Across this batch: a copy button revealed on `group-hover` alone was a tab stop nobody could see; a stacked bar, a donut and a goal ring each had **no role and no name**, so their numbers existed only in hover tooltips; a `MultiToggle` used a roving tabindex but handled no keys, so the selection could never be changed from the keyboard; a `UserAvatar` was an unlabelled `div` whose only `alt` was on the happy path. Hover-revealed needs `focus-visible:` on the same property, and any drawn chart needs `role="img"` plus a text alternative naming every slice. | A11y |
| 2026-08-27 | Design | Before deleting a "duplicate" component, check whether the original already does the job better. `MetricBar` hand-rolled a label row over `Progress` — but `Progress` already had `label`/`showValue`/`formatValue` *and* wired the label as `aria-labelledby`, so the hand-rolled version's only distinguishing feature was a missing accessible name. `StatTile` likewise re-implemented `StatCard` entirely. The rewrite in both cases was subtraction, not addition. | Design |
| 2026-08-27 | Gotcha | A React state update in the render phase is a bug even when it looks like a guard. `PagedPanel` clamped its page with `if (safeCurrent !== current) setCurrent(safeCurrent)` at the top of the body; React re-runs the component immediately and warns. Derive the clamped value for this render and resync in an effect. A test that spies on `console.error` while shrinking the list is what pins it. | React |
| 2026-08-27 | Gotcha | Spreading leftover props onto a repeated child is not "passing them through". `MultiToggle` spread its rest props onto **every option button**, so a caller's `onClick` silently replaced each option's own handler and an `id` was duplicated once per option. Rest props describe the component's root; if the root is a group, they belong on the group. The prop type has to say so too — `ButtonHTMLAttributes` on a component whose root is a `div` was the tell. | React |
| 2026-08-27 | Gotcha | A test that imports a whole barrel races with module init and fails intermittently under a full suite while passing alone. A flaky test is worse than no test: assert against the barrel *source* with `readFileSync` when what you are checking is that an export line exists. (And `import.meta.url` is not a `file:` URL under Vitest's transform — resolve from `process.cwd()`.) | Testing |
| 2026-08-27 | Gotcha | A class built from **two** interpolations is almost never safelisted. `text-${color}-${intensity}` in the Stat tiles could only ever emit for the one step the generator covers (`-500`), so every other `intensity` value rendered no colour at all — silently, since a missing text colour just inherits. One interpolation against a generated shape, or nothing. | Theme |
| 2026-08-27 | Gotcha | A portaled node is not a descendant of a `dark` class that sits anywhere below `<html>`. The kit's `useTheme` toggles `dark` on `document.documentElement`, so body-portaled tooltips, modals and dropdowns inherit it correctly — but a *test harness* that fakes dark mode with `<div class="dark">` puts every portaled node outside it, and the dark styles silently never apply. The screenshot then shows light-mode styling in the "dark" half and looks like a real bug. Fake the theme the way the app sets it, on the root element. | Testing |
| 2026-08-27 | Design | "Preferred side" is the honest name for a tooltip's `position`. A tooltip that always honours the requested side runs off-screen at the edges; one that flips silently confuses the caller. Modelling it as a preference — flip to the opposite side, fall back to a perpendicular one, clamp the box, then *slide the caret* so it still points at the trigger — is the whole feature, and it is pure geometry. Extracting it to a framework-free function let both kits share one implementation and let the interesting cases (every side at every corner) be tested against real numbers instead of through a rendered component, where JSDOM reports every box as zero-sized. | Design |
| 2026-08-27 | Gotcha | A component measured in a layout harness inherits that layout. A `Tooltip` wrapper dropped into a CSS grid becomes a grid item and **stretches to the full column**, so the tooltip correctly centres on a 257px-wide trigger and looks wildly misplaced against the 60px button inside it. Before believing a positioning bug, print the trigger's `getBoundingClientRect()` — the element you think you are measuring may not be the element the browser is measuring. | Testing |
| 2026-08-27 | Design | A CSS-triangle arrow (`border-<side>-<colour>` on a zero-size box) has **no outline of its own**, so it only reads against a background it contrasts with. On a light tooltip it was a white triangle on a white page — invisible, and reported as "the arrows do not show". The fix is a rotated square that shares the bubble's fill *and* its border, with the border on only the two outward-facing faces: the two facing into the bubble share its fill and disappear, so the arrow reads as part of the shape rather than a diamond stuck to it. This also forces the bubble to use a solid `border` rather than a translucent `ring`, because a translucent edge composites differently over the page than over the fill and the join would not line up. | Design |
| 2026-08-27 | Testing | "It renders" is not "it is visible". A DOM probe confirmed the arrow existed at the right size, the right offset and with the right coloured edge on all four sides — and it was still invisible to the user, because nothing checked it had an *outline*. When a bug report is about something not showing, assert the property that makes it show (contrast, border, colour against its backdrop), not merely its presence. | Testing |
| 2026-08-27 | Gotcha | A demo that *implies* a boundary it does not have teaches the wrong thing. The tooltip collision example put triggers at the corners of a dashed box and labelled them "no room above" — but collision was measured against the **viewport**, which had room in every direction, so nothing ever flipped and the labels were simply false. The component was correct and the documentation of it was the bug. When a demo asserts behaviour in prose, the demo has to actually produce that behaviour, or the reader concludes the component is broken. The fix was to make the claim true: an optional `boundary` so the tooltip can collide against a container, intersected with the viewport so it still never leaves the screen. | Demos |
| 2026-08-27 | Gotcha | `useRef().current` is `null` during the first render, so passing it straight to a prop (`boundary={boxRef.current}`) silently does nothing until some unrelated state change forces a re-render — and then it starts working, which makes it look intermittent. When a DOM node has to travel *as a prop*, hold it in state via a callback ref (`ref={setNode}`), which re-renders when the node mounts. | React |
| 2026-08-27 | Gotcha | React does not translate raw SVG attribute names. `clip-rule`, `fill-opacity`, `stop-color` and friends log `Invalid DOM property` and are **dropped** — so an icon pasted from exported SVG renders subtly wrong (an ignored fill rule turns a donut into a disc) while looking plausible at a glance. Nine icon components shipped this way and were only found when a demo page finally rendered one. Icons pasted from a design tool need a lint or a test that scans for the kebab spellings; the Vue kit is unaffected because templates accept them. | React |
| 2026-08-27 | Testing | `tsc … | grep -c ""` prints the *number* of error lines, not the errors. Reading "1" as a pass shipped a `ReferenceError` to the user — the compiler had caught it and the pipeline hid it. Never reduce a verification step's output to a count you then have to interpret: print the errors, or assert on the exit code. | Testing |
| 2026-08-27 | Design | When two components draw the same picture, the one with the richer *interaction* is usually the better base, even if the other has more props — behaviour is harder to port than options. `MeterGroup` had range, orientation, states and meter semantics; `MultiProgressBar` had hover dimming and a cursor-tracking tooltip. Moving the props into the interactive one was mechanical; moving the interaction the other way would not have been. Deprecate rather than delete: keep the old file compiling with an `@deprecated` block and a worked migration example, and unregister its demo page so nobody builds anything new on it. | Design |
| 2026-08-27 | Gotcha | Clamping each segment of a stacked bar to 100% *independently* hides an overflow instead of showing it: values summing past the range silently push the last segments off the end of the track, and the bar looks merely full rather than wrong. Scale the shares down together so the proportions stay truthful. | Design |
| 2026-08-27 | Design | When a control's `variant` union does not match any family in the kit, check what it is actually describing. `MultiToggle`'s `theme | solid | soft` named three ways of drawing the **indicator**, not the track — so it could never line up with `Panel`, and callers had no way to put a segmented control on a glass surface at all. Splitting it in two (`variant` = the Panel surface family for the track, `indicator` = how the active segment is drawn) made both axes independent and gave the track all eight surfaces for free. A prop that resists being mapped onto a shared scale is usually a prop that is named after the wrong thing. | Design |
| 2026-08-27 | Design | `Panel`'s per-variant class switch was private to `Panel`, so any other control wanting to look like a card had to copy it — and would drift. Promoted to `getSurfaceVariantClasses(variant, tone, overrides)` in the theme, with the base styles and the glass rim beside it. The test that matters is not "does it render" but "does it contain every class `Panel` would put on the same surface at the same tone", which is assertable directly against the getter. | Theme |
| 2026-08-27 | Gotcha | A generated theme token whose shape is not in the safelist produces **no CSS at all**, and the failure is near-invisible: `border` with no `border-{c}-400/40` behind it falls back to `currentColor` and paints a near-black rule around a coloured pill. Sixteen shapes were missing for all 21 tones — Panel's `muted` copy, its overlay gradient and decoration wash, StatCard's decoration corner, Tabs' segmented container, and MultiToggle's whole `tonal` indicator bar its light fill. The bug survived because the theme *looked* right: the strings were generated correctly and there was simply nothing behind them. Any per-tone class built from a template literal needs its shape declared in `generate-safelist.mjs` in the same commit, and verified against the built stylesheet — not against the safelist source, which can also be wrong. | Theme |
| 2026-08-27 | Testing | Check a safelist claim against the **built CSS**, not the safelist file. Expanding `@source inline()` patterns and diffing them against the theme's generated classes reported 14 missing shapes, one of which (`bg-{c}-100/80`) was in the stylesheet all along via another route. The artifact you ship is the only authority; the source that is supposed to produce it can be incomplete in both directions. | Testing |
| 2026-08-27 | Design | A raised white pill on a light track is not a selection indicator — it is a shadow. `MultiToggle`'s `solid` indicator had `bg-white shadow-sm` and nothing else, so on `elevated`, `outlined` or `default` tracks the only thing marking the active segment was its blue *label*; the pill itself was invisible. Every indicator now carries a tone-following border. The general rule: an element whose fill matches its container needs an edge, and that edge must name its colour — `border` alone resolves to `currentColor`. | Design |
| 2026-08-27 | Gotcha | Delegating a state prop to a child means the state does not exist wherever that child does not. `PagedPanel` passed `loading` to `Panel`, so its `bare` mode — which renders no Panel — had **no loading treatment at all**: the prop was accepted, typechecked, documented, and went nowhere. Any component with a "render without the wrapper" escape hatch has to own the states it advertises, not forward them. `Omit` the forwarded names from the inherited props so the two cannot both fire. | Design |
| 2026-08-27 | Design | A loader that replaces the *whole* component throws away the parts that were already correct. A paged panel collapsed to a centred spinner loses its title, its nav and its position indicator — the user cannot see where they were while waiting. Replace only the region that is actually loading, and shape the skeleton like that region's content so the block keeps its height. | Design |
| 2026-08-27 | Gotcha | In Vue, `interface WrapperProps extends ChildProps` plus `v-bind="$attrs"` **silently drops every inherited prop**. Declaring a prop removes it from `$attrs`, so a wrapper that inherits its child's prop type and then forwards only attrs forwards nothing that matters: `PasswordInput` swallowed `size`, `variant`, `tone` and the validation status, and `Input` fell back to its defaults. It looked like it worked because *native* attributes (`placeholder`, `autocomplete`) still fell through — the props that break are exactly the kit's own. Forward the declared props explicitly, built by removal (`const { own, ...rest } = props`) so a prop added to the child needs no edit. React's spread has no equivalent trap. | Vue |
| 2026-08-27 | Testing | The assertion that catches a broken wrapper is markup equality with the thing it wraps, not "it renders". `PasswordInput` rendering *something* passed every existing test while three-quarters of its API did nothing. Comparing its `<input>` class list against a bare `Input` at the same settings is one line and fails the moment a prop stops arriving. | Testing |
| 2026-08-27 | Design | A prop that tints two different things is one prop too few. `StatCard`'s `valueTone` coloured the label *and* the value, so the common case — a muted label over a coloured figure — was unreachable. The same applies to size: label and value each want their own scale, falling back to the component's when unset. Splitting them is additive and the fallback keeps every existing call site rendering the same. | Design |
| 2026-08-27 | Design | A decoration a component draws for itself will drift from the one its container already draws. `StatCard` painted a hard `rounded-bl-[100px]` quarter-circle pinned to its corner — implied silently by `icon`, so you got it whether or not you wanted it — while the `Panel` underneath had a proper `decoration` system with gradients and shapes. Deleting the local one and forwarding to `Panel`'s removed code, made the flourish consistent with every other surface, and turned an implicit side effect of `icon` into an explicit choice. | Design |
| 2026-08-27 | Design | When one feature has two renderings, model it as one value plus a type, not two props. `progress` (a corner spinner) and `progressBar` (a bottom bar) were separate props that could both be set and disagreed about which tone and value to use. One `progress` with `progressType: "spinner" \| "bar"` makes the exclusivity unrepresentable; the old prop stays as a deprecated alias that implies the type. | Design |
| 2026-08-27 | Gotcha | An `absolute inset-0` overlay covers its *nearest positioned ancestor*, which for a child passed into a padded container is the container's inner content box — not the container. `StatCard`'s loading overlay filled Panel's padded body, inset on every side, and `rounded-[inherit]` inherited no radius from that box: a square overlay inside a rounded card. If the wrapper already offers the feature (Panel has `loading`/`loaderType`), delegate to it rather than rendering your own at the wrong level. | Design |
| 2026-08-27 | Design | A determinate spinner exists to show the number, so the number has to be legible. `ProgressSpinner` put a 6–12px percentage inside a 16–40px ring — present, correct, and unreadable at every size on the scale. When a component's whole purpose is one piece of information, size the component around that information rather than fitting the information into the component. | Design |
 | 2026-08-28 | Testing | In jsdom, React 19 registers its delegated listener under the legacy camelCase `webkitAnimationEnd` — not `animationend` — because jsdom's CSSStyleDeclaration exposes `webkitAnimation`, so `getVendorPrefixedEventName` picks the WebKit name. Synthetic `onAnimationEnd` handlers only fire if the test dispatches `new Event("webkitAnimationEnd")` (and jsdom has no `AnimationEvent`, so `animationName` must be defined on the event manually). Real browsers use the unprefixed name, so this is test-only. Verify with a probe that logs `EventTarget.prototype.addEventListener` registrations — the name dispatched must be one React actually subscribed to. | DatePicker |
 | 2026-08-28 | Testing | `vi.useFakeTimers()` (default) fakes `setTimeout` and starves React's scheduler, so async state updates scheduled on it never flush inside `act`. When a test needs a frozen "today" *and* real async flushing, fake only `Date`: `vi.useFakeTimers({ toFake: ["Date"] })` + `setSystemTime(...)`. | DatePicker |
 | 2026-08-28 | Date | date-fns v4's `parse` is exact, not lenient: pattern `MMM` matches only `Mar` — `March` against `MMM d, yyyy` is an Invalid Date. To accept both spellings, normalise month names before parsing (try raw, then abbreviated, then expanded candidates). The reference date only fills fields missing from the *pattern*, never fields missing from the input. | DatePicker |
 | 2026-08-28 | Tooling | Importing from the `date-fns` barrel re-exports the whole library, and pulling it through the component barrel pushed vitest's transform past a 5 s test timeout (the SmartGridLayout barrel test). Use per-function entry points (`date-fns/format`, `date-fns/parse`, …) — tiny modules, and `tsc` resolves them from `common/` once `date-fns` is installed at the repo root (where `common/` resolves its deps, cf. `crypto-js`). | DatePicker |
 | 2026-08-28 | Tooling | `tsup`'s `onSuccess` Tailwind-CLI step can fail silently (sandboxed npm cache → EROFS), leaving `dist/index.css` as the tiny tsup CSS shim (~550 B) instead of the full ~1 MB bundle. Check the file size after any `npm run build`; re-run the CLI manually with `npm_config_cache` pointed at the workspace. | DatePicker |
 | 2026-08-28 | TypeScript | A named React type returned from one module (`RefCallback<HTMLElement>`) is rejected where another program's `Ref<HTMLButtonElement>` is expected when the demo typechecks kit *source* in its own program (two `@types/react` copies → "Two different types with this name exist"). Return a plain structural function type (`(node: HTMLElement \| null) => void`) instead — structural types survive the boundary, named aliases don't. | DatePicker |
| 2026-08-30 | PrimeVue import / Avatar | Porting PrimeVue's Avatar *onto* `UserAvatar` rather than beside it: keep ONE component — the `user` object stays the kit's identity API, and PrimeVue's four contents (`label`, `icon`, `image`, template slot) fold into it with PrimeVue's own precedence (label > icon > image), our ladder decides the box and the tone chip the skin, with `normal`/`large`/`xlarge` mapped onto `md`/`lg`/`xl` so a PrimeVue call site drops in untouched. Three parity notes: (1) a parent's `onError` DOES see a child `<img>` error in React — `error` is non-delegated and React attaches at each handler's node, but the synthetic dispatch walks the *component* tree, so the `...rest` spread gives the PrimeVue `@error` API for free (verified by test); (2) unlike PrimeVue, which emits `error` and then shows a blank box, an img failure must *fall back* (initial → glyph) — a broken avatar URL should never blank a person out; (3) with `inheritAttrs: false` + `v-bind="restAttrs"`, an explicit `:aria-label` bound after the spread silently overrides the caller's attr — the effective value has to read `attrs["aria-label"]` first, same trap on both frameworks. | UserAvatar |
| 2026-08-31 | PrimeVue import / Toolbar | PrimeVue's Toolbar is three wrapper divs (`start`/`center`/`end`) in a `justify-between` row — and the wrappers render even when their slot is empty. Omit the empty ones and `space-between` silently misplaces content: an `end`-only bar becomes a *single* flex child and sits on the **left**, not the right. The port keeps all three region divs in the DOM unconditionally (PrimeVue parity, and the layout is then correct for every region subset — asserted in tests). React can't take named slots, so the regions became `start`/`center`/`end` ReactNode props plus `children` appended as a fourth group (never silently dropped — the StatCard trap). One a11y divergence to keep visible: `role="toolbar"` needs no accessible name (unlike the Carousel `region`, which must have one), and PrimeVue exposes only `aria-labelledby` — so the component deliberately ships unnamed and the docs push `aria-label` per instance, since on a page with several toolbars the name is the only thing telling "Formatting" from "Filters". | Toolbar |
| 2026-09-01 | Toolbar / Panel surface | Giving the Toolbar Panel's surface meant sharing, not copying: a toolbar is a sideways Panel, so it takes `variant`/`tone`/`padding`/`corner` straight from the shared theme (`getPanelToneStyles`, `getSurfaceCornerClass`, `getSurfacePaddingClass`) and the per-variant chrome from Panel's own `variantBaseStyles` + `GLASS_RIM`, now exported from `Panel.tsx` — the FormSection anti-drift pattern, aliased not redeclared. Nesting a `Panel` and putting `role="toolbar"` inside its body was the wrong shape: the role element and the attrs (`aria-label`, `id`) must be the same node the consumer styles, so Toolbar owns its root and borrows Panel's paint. Two details: the regions wrap in `SurfaceProvider` so an `Input` on a glass bar reads the same surface tokens as one on a glass card; and the container padding scale is coarse — `sm` is already `p-4 sm:p-5` — so a compact bar defaults to `padding="xs"`, not `md` the way a Panel does. | Toolbar |
| 2026-09-01 | Shell seams / PageHeader | Two components drawing the same visible line must spell it once. The demo's hand-rolled main-column header (h-14, `neutral-200/70`, `slate-950`) met the SideMenu's logo header (h-15, `border-gray-200`, `neutral-900`) and the seam broke at the border between them. Fix: a new kit `PageHeader` — Toolbar's region anatomy (`start`/`center`/`end` + `children`, empty regions hold place), but a `<header>` (banner landmark), no `variant`/`padding`/`corner` props *on purpose*, and the height/seam/fill imported from `SIDE_MENU_HEADER_HEIGHT`/`_SEAM`/`_FILL` constants in `common/theme/Theme.ts` (the only home both kits' `../theme` stubs reach, and where class-string registries already live). `SideMenu` paints the same constants — the Vue template got a `logoHeaderClass` computed so the strings appear once in the SFC too — and tests assert the constants themselves, making drift red rather than visible. When the contract is component-to-component, put the anchor in the shared theme module rather than re-exporting through a heavy SFC; when it is component-to-component *within one kit*, exporting from the sibling component (Panel's `variantBaseStyles`) is fine. | PageHeader, SideMenu |
| 2026-09-01 | PrimeVue import / ScrollArea | Three lessons from a port whose source wasn't in the checkout: (1) PrimeVue's ScrollArea is newer than v4.5.5 and has no GitHub source yet — the docs' markdown endpoint (`https://primevue.dev/<page>.md`, reachable from the page's "Copy Markdown") yields the complete API/examples/props as clean text, which beats scraping the rendered page. (2) PrimeVue's Radix-style primitive sets (Viewport/Content/Scrollbar/Handle/Corner) collapse to one kit component with props when the kit has no composition idiom — the geometry internals (hidden native scrollbar on the viewport, thumb sized `viewport/content`, ResizeObserver + scroll-event re-measure, pointer-capture drag) are the port, not the DOM ceremony. One trap that only surfaces in use: hover must track the *root*, not the viewport — the bars overlay the viewport, so hovering a bar that listens to its own viewport fires pointerleave and flickers the bar away. (3) Overflow-driven behaviour is untestable in jsdom (no layout) unless tests stub `scrollHeight`/`clientHeight` and fire a scroll event to re-measure — and React renders `data-x={bool || undefined}` as `"true"`, so flag attributes need `? "" : undefined`. The kit's eight copied `[&::-webkit-scrollbar]` strings (webkit-only lies — Firefox never obeyed) now have a real home to migrate to. | ScrollArea |
| 2026-09-01 | New control / ColorSwatches | Designing from scratch (not a port) forced the questions a port hides. Three earned notes. (1) Expand/collapse should *unfold one layout*, not crossfade two: the first attempt paired grid rows trading `1fr 0fr` ↔ `0fr 1fr` and it read as a replacement — dots jumped as strips swapped. The natural version keeps the full flex-wrap laid out *always*, clipped by `max-height` between one computed line and the measured content height (`ResizeObserver` on `scrollHeight`), with hidden dots holding their slot at `width: 0` so nothing reflows; expanding spreads the overlap margins, pops dots on a per-index `transitionDelay`, and fades labels in — one continuous motion, everything stays mounted, screen readers see every dot either way. The mirror required a fix: `width: auto ↔ 0` is not animatable, so collapsing snapped to the condensed layout *before* the cascade could run (height then shrinking over an already-collapsed row). The retract holds the expanded layout for the animation's duration (a transient `collapsing` state gating width/margin, cleared by a timer) and commits the condensed geometry when the hold ends — and the clip's collapsed height must be the exact line advance (`padding + line + row-margin`), not an estimate, or the resting state clips labels at the row's bottom. (2) Width-aware condensing must distinguish *measured* narrow from *unmeasured*: `width === 0` (jsdom, first paint) means "no constraint yet", not "zero space" — conflating them made every test condense to one dot. (3) The Picker's rose/emerald drift is a standing tax on colour components: tone→class maps must be literal `Record`s (`red: "bg-red-500 dark:bg-red-400"`), never `bg-${tone}-500` — Tailwind only emits what it can see. Vue parity footnote: `v-bind="restAttrs"` must come **before** `@pointerenter` in the template, so the composed handler (which calls the parent's) wins — the mirror image of spreading `...rest` before `onPointerEnter` in React. | ColorSwatches |

## `@deprecated` is documentation, not removal

Asked to move the ECG strip out of `StatCard` into a child card, I added the child card, tagged `health`/`healthBpm` `@deprecated`, left the render branch in place, and wrote "moved" in the report. The user then saw the health examples still on the demo page — because the demo called the prop, and the prop still worked.

A JSDoc tag changes nothing at runtime and nothing in a demo. When the instruction is *move X out of Y*, "done" means Y can no longer do X: props gone, render branch gone, imports gone, and every call site migrated — including the ones in `// @ts-nocheck` files, which the compiler will not point at.

Verify it on the rendered output, not the prop table. A DOM probe counting `<canvas>` elements settled this in one command; reading the type definition would have shown a prop marked deprecated and told me nothing about what the page draws.

## A wrapper that renames its base's props is not inheritance

The Stat tiles all "extended `StatCardProps`" and none of them actually inherited it: each `Omit`ed nine or ten props and renamed what survived. Two consequences that only showed up when I tried to drive them all from one set of controls:

- `StatGraphTile` omitted `variant` and reused the name for the chart kind, so it was the one card in the family that could not be given a surface. A collision like that is invisible while each component has its own playground — every demo just shows the props that component happens to have.
- Tiles that extended *another wrapper* rather than the base inherited the renames as well, so the drift compounded a layer at a time.

The check that catches this is a `describe.each` over every member asserting the same base-prop contract against **rendered output**. Types cannot catch it: a wrapper that declares a prop and forgets to forward it type-checks perfectly.

## Shared demo controls are a test of the refactor, not a convenience

The requirement was "the playground options need to be the same as the base card". Two hand-maintained control lists satisfy that for exactly as long as nobody adds a prop. Extracting one hook that returns a `StatCardProps` object and spreading it onto every variant makes the requirement structural — and it only compiles *because* every variant really does take the base props, so the demo doubles as a check that the rebase is real.

## Read the attribute, not the pixel — twice, for two different reasons

Verifying the chart work headless produced two false alarms in one screenshot:

- **The bars were missing.** Not a bug: the mount animation had not completed under `--virtual-time-budget`. Re-rendering with `chartAnimation={false}` produced the rects. Anything that animates in needs its animation disabled before a headless screenshot means anything.
- **The axis labels looked orange.** Also not a bug — dumping the DOM showed `fill="#94a3b8"`, the correct slate-400. That is the SwiftShader channel-wrap artifact again, now three times.

Both would have cost real time to "fix". The DOM dump answered each in one command.

## Share the state, not necessarily the chrome

Three components wanted paging. The instinct was to make the two visible ones share a header component; the right split was to share only `usePager` — index, clamp, end conditions — and let each keep its own strip, because `PagedPanel`'s header carries a title, subtitle and divider that a metric card has no room for.

The test for where the seam goes: what would be a *bug* if the two disagreed? Two pagers that clamp differently is a bug. Two pagers that look different is a design decision. Share the first, not the second.

Extracting the clamp fixed a crash by construction — one copy read `data[index]` with no clamp and died when a reload returned a shorter list.

## An action control inside a clickable container needs stopPropagation

The pager arrows sit inside a card that is often `onClick`-able. Without `stopPropagation` on the arrow handler, pressing it pages *and* activates the card — two things happen, one of which the user did not ask for. Easy to miss because it only shows up in the combination, and neither component is wrong on its own.

## "Does not provide an export named 'default'" points at the importer, not the culprit

The error named an example file that plainly had a default export. The cause was a circular import two modules upstream: a component did `import { Panel } from "."`, and the barrel re-exports that same component. Vite HMR re-evaluates the barrel, an importer sees it half-initialised, and the missing binding is reported wherever the import statement happens to live.

Two things follow. First, when this error names a file whose exports are obviously fine, stop reading that file and go looking for a cycle through the barrel. Second, a component should never import its siblings via the package barrel — always the sibling module directly. It costs nothing and removes the cycle entirely.

Adding one new export to a barrel is enough to change evaluation order and turn a latent cycle into a reported bug, so this tends to surface right after an unrelated-looking change.


## Reproduce the failure mode before explaining it

Told that a module "does not provide an export named 'default'", I reasoned my way to a circular import through the barrel — a real latent problem, and not the cause. The user hit the same error again, which is what a confident wrong answer earns.

What settled it took two commands: connect to Vite's HMR socket and touch the file (Vite sends `full-reload`, not the `js-update` the error's `?t=` implied — so my story was already impossible), then truncate the file and request it (Vite serves a module with no exports — exactly the error).

The cause was my own tooling: rewriting a file with `cat > file` or a read-then-write script leaves it empty for a few milliseconds, and a running dev server's watcher can read it in that window. Write to a temp file and `mv` it into place, so the watcher only ever sees a complete file.

Two things I should have taken as signals much earlier. `tsc`, the production build and a fresh dev server all passed while the user kept seeing the error — that combination means the source is fine and the failure lives in a *stateful process*, not in a file. And the server recovers on its own while the browser does not, so the fix on the user's side is a reload, not a code change.

## A global string replace in a test file is not a scoped edit

Updating Picker's tests for a changed class shape, I used a plain `str.replace` — which replaces every occurrence. The same assertion text existed in `TagPicker`'s describe block in the same file, and TagPicker had not been migrated, so I silently rewrote a passing test for an untouched component into a failing one.

It cost a debugging detour because the failure looked like it was in the code I had just changed. The tell was the line number in the failure — line 63, not line 22 — which I should have read on the first pass instead of assuming the failure belonged to the test I had edited.

When editing tests, anchor the replacement on enough surrounding context to identify the one block, or pass a count.

## Four copies of the same tokens is the default outcome, not an accident

`Input`, `Select` and `SearchBar` each had a byte-for-byte copy of the same tone tokens, size scale and validation surfaces — including the same comments, which is how you can tell they were copied rather than independently derived. Asked to make a fourth component "look like the others", the tempting move is a fifth copy.

Promoting them to the theme and migrating two of the existing three **with no test changes** is what proves the tables were identical; if a migration needs a test edited, the copies had already drifted and that edit is the bug being found.

## Share what would be a bug if it disagreed; keep what is deliberately different

Migrating four fields onto one set of theme tokens, three were pure copies and one was not. `InputGroup` draws its edge with an `outline` instead of a `ring` — because its addons sit flush against the group's edges with opaque fills and paint straight over a ring, while outlines are painted after all descendants. That difference is a fix, recorded in a comment right above the tokens.

Folding it into the shared shape "for consistency" would have reintroduced the exact bug the comment describes. So the rule is not *share everything that looks similar*: share what would be a defect if two components disagreed, and leave alone what differs on purpose. `SearchBar` kept one genuinely local map for the same reason.

The migration test is whether existing tests need editing. Three components moved with **no test changes**, which proves the copies were identical. Had one needed an edit, that edit would have been a drift bug surfacing, not a chore.

## The same prop can correctly mean opposite things on two controls

`loading` on a picker should disable the trigger: there is nothing to choose until the list arrives, and opening onto an empty list tells the user "no results" when the truth is "not ready". `loading` on a search bar must *not* disable the input: the whole point is that you keep typing while the previous query resolves, and disabling would swallow keystrokes and fight the debounce.

Consistency across a component family is about the shared vocabulary — the prop name, the spinner, `aria-busy` — not about every component reacting identically. Ask what the control is for while it waits.

A related detail: don't dim a loading control. The dim belongs to `disabled`, where nothing else explains the inertness. On a loading control the spinner is the explanation, and fading it fades the one element carrying the message. `cursor-wait` says "not now" without hiding anything.

## An accent colour and a surface colour are not the same prop

Renaming SplitView's `color` to `tone` and feeding that one value to both the active-row accent *and* the new surface variant tinted the entire two-pane layout blue by default — silently repainting every existing usage.

The accent exists to stand out against the surface. Pointing both at one prop means the louder the accent, the louder the background it is trying to be distinguishable from, which is self-defeating as well as a behaviour change nobody asked for. Splitting them (`tone` for the accent, `surfaceTone` defaulting to `neutral`) keeps the default appearance identical to before and makes tinting opt-in.

The general shape: when adopting a shared system adds a *new* consumer of an existing prop, check whether the prop means the same thing to both consumers before reusing it.

## A fill replaces; a tint composites

SplitView differentiated its list pane with an opaque `bg-gray-50/80 dark:bg-gray-900/80`. That works exactly as long as the container behind it is also opaque. The moment the component gained glass variants, an opaque pane fill would have painted straight over the backdrop on that half.

`bg-black/[0.025] dark:bg-white/[0.025]` reads the same on a solid surface and composites correctly on a translucent one. When one region of a themeable surface needs to differ from its neighbour, tint it — do not fill it.

## An affordance at `opacity-0` is not an affordance

SplitView's expand caret only appeared on hover, so on a list where some rows have sub-items and some do not, there was no way to tell which was which without sweeping the mouse across every row. The feature existed and was effectively invisible.

Hover-reveal is right for a *secondary* action on a row that is obviously actionable. It is wrong when the control's presence is the only signal that a capability exists.

## Use a quoted heredoc when the text contains backticks

Appending a Markdown report with `<<PY` instead of `<<'PY'` let the shell run command substitution on every backtick in the document. It "succeeded" — the file was written, the script printed its success line — with every backticked identifier silently replaced by nothing, gutting both files.

Always `<<'EOF'` for content. And when a write is followed by a wall of `command not found`, that is the write being corrupted, not incidental noise: check the file before moving on.

## Check whether a component is even reachable before planning work on it

Asked to harden `SmartGridLayout`, the first useful thing I did was grep for its importers: there were none. It was absent from the barrel, had no tests and no docs page, and no consumer could import it at all.

That single fact reshaped the plan. Every rename became free — no call site can break when there are no call sites — so `editThemeColor` → `tone` needed no deprecation dance. And the "bugs" were not regressions to be careful around; they were the state the code had always been in, because nothing had ever exercised it.

Two greps (`grep -rn ComponentName src demo` and a look at the barrel) are worth doing before any plan for an unfamiliar component, and the answer changes how much caution the work deserves.

## `{ ...obj }` does not copy the arrays inside it

Three sites did `const next = { ...section }` and then wrote `next.rows[i] = …` or `next.items.push(…)`. The spread copies the object; `rows` and `items` are still the very same arrays React holds as `prev`.

It stays invisible until something reads the previous snapshot — which is exactly what persistence does. Adding autosave on top would have written corrupted layouts and made it look like a storage bug.

A deep-frozen input turns this class of error into a throw at the point it happens, which makes it a one-line test rather than an afternoon.

## An error boundary cannot catch a call made in its parent

Wrapping each dashboard tile in a boundary and writing `<Boundary>{def.render()}</Boundary>` does nothing. The `render()` call is evaluated while the **parent** builds its element tree, so the throw happens before the boundary has mounted, and a boundary only catches what its children throw during their own render.

The fix is to pass the function and let a child component call it: `<Boundary render={def.render} />`, where the boundary renders `<TileContent render={...} />` internally. Now the call happens inside the subtree the boundary is watching.

The same trap applies to anything that looks like "wrap this value" but is really "wrap this computation" — Suspense included.

## Fix the bug you wrote down, or say you didn't

I catalogued the fragile init-sync as bug §1.5 in the plan, then built four phases on top without fixing it, and only came back when the user said they were seeing issues. Worse, it turned out to be *more* severe than my own note: it did not just risk re-running, it discarded updates permanently when they arrived during an edit.

A plan entry is not a fix. If a phase ships without addressing something the plan listed, the progress note has to say so explicitly — otherwise the written plan reads as done and the bug becomes invisible to everyone, including the person who found it.

## A `display: none` element measures zero, including in the ref that just hid it

The section ghost was sized from a height measured in the section's own `ref` callback. Hiding the dragged section re-ran that callback, the element now measured `0`, and the stored height was overwritten on exactly the render where the ghost needed it — so the placeholder collapsed to a hairline, which is the thing it existed to replace.

Any measurement cached from a ref has to be guarded against the states where the element is not laid out. "Only record a value greater than zero" is usually enough, and it is cheaper than reasoning about callback ordering.

## jsdom drops `clientY` from synthetic drag events

There is no constructible `DragEvent` in jsdom, so Testing Library falls back to a plain `Event` and quietly discards pointer coordinates from the init object. Every `event.clientY < midpoint` comparison then reads `undefined < n` — always false.

The failure mode is worse than a crash: the handler still runs and always takes the same branch, so a test asserting that branch **passes for the wrong reason**. Two of mine did. Build the event with `createEvent`, `Object.defineProperty` the coordinate onto it, and stub `getBoundingClientRect` — jsdom reports zero-size boxes, so a midpoint is meaningless without it.

## Two drag types on one surface need two MIME types

Sections and items are both dragged around the same grid. Sharing `text/plain` meant every item drop zone lit up while dragging a section, because those handlers read the payload and look it up as an item id — a miss, but only after the highlight.

Giving each kind its own MIME type makes a drag visible only to the handlers that understand it, which is cheaper and more robust than every handler defensively checking whether the payload is the kind it wants.

## Synthetic drag events do not test drag-and-drop

Eleven passing tests, and the feature did nothing in a real browser. Dispatching `dragstart` / `dragover` / `drop` straight at a target verifies your handler logic and nothing else: there is no drag session, so nothing can cancel it, and nothing bubbles through the elements a real pointer would cross.

Three things were wrong that only a real drag reveals:

- **Hiding the drag source cancels the drag.** The browser needs it rendered while it takes the drag image. Defer the hide by a frame.
- **Unmounting the drag source cancels the drag.** A placeholder that removes the source from the list looks right in jsdom and dies in Chrome. Keep it mounted and `display: none`.
- **Sibling handlers that `stopPropagation()` swallow it.** Any nested drop target between the pointer and your listener will eat the event unless it knows to stand aside.

Also: `dragover` fires before React flushes `dragstart`'s state, so a handler gated on state misses the first frames and never calls `preventDefault()` — the browser refuses the drop for that window. Gate on a ref.

The test that would have caught it dispatches at a **descendant** of the target and lets the event bubble. Prove it by reverting the fix and watching it fail.

## An insertion placeholder cannot be driven by per-element hover

Dragging with a placeholder that occupies space is a feedback loop waiting to happen: inserting the placeholder shifts the layout, the target moves out from under the pointer, `dragleave` fires, the placeholder is removed, the layout shifts back, `dragover` fires. The user sees flicker.

The fix is to stop hit-testing live. Snapshot the item geometry once at `dragstart` and resolve the insertion point against that fixed snapshot for the whole drag — the placeholder then cannot influence its own position. Move the handlers to the container while you are there, so a drop landing on the placeholder still counts.

## `drop` fires before React re-renders, so drop handlers must read refs

`dragover` sets the pending target in state; `drop` arrives immediately after, closing over the render from *before* that update. On the first drop of a drag the handler reads `null` and silently does nothing — which presents as "it doesn't save".

Anything a drop handler needs must live in a ref that `dragover` writes synchronously. State is still worth keeping in parallel for rendering; the ref is what the handler trusts.

## A throw inside an event handler is silent

`event.dataTransfer.dropEffect = "move"` throws when `dataTransfer` is absent, as it is on synthetic events. Everything after that line simply never ran, with no test failure pointing at it — four tests failed on assertions about *ordering*, which sent me looking at the reorder logic instead of at a null property access three lines up.

When a handler "half works", check for a throw partway through before debugging the logic below it.

## A hand-rolled backdrop is a sign the control should be a primitive

An icon button was invisible in dark mode because its bespoke chip —
`bg-white/85 dark:bg-neutral-900/85` — only ever applied the light half. I could have chased why the dark variant did not win. The better move was to delete the chip: a solid kit `IconButton` already carries its own light and dark treatment, needs no backdrop, and reads as chrome over arbitrary content.

The general rule: writing a `dark:` pair by hand to make a *control* legible means the control is being built rather than used. Reach for the primitive and the theme handles both modes for free.

## Chrome inside a themeable component must follow its own theme

`SmartGridLayout` grew `variant` and `tone`, and every surface honoured them — except the editor's own buttons, which stayed `outline` / `ghost` / `slate`. The editing UI is the part the user looks at most while configuring, and it was the one part that ignored the configuration.

When adding a variant system, sweep the component's *own* controls too, not just the content surfaces. A map from the surface variant to the matching control variant makes it structural rather than a judgement call at each call site.

## A component that will be embedded should default to drawing nothing

`SmartGridLayout` defaulted to a `subtle` panel. Dropped into a page that already had its own container — worse, one with a background image — it drew a second grey slab on top, which is exactly what the user saw.

The default for anything meant to be embedded is *no surface*: no background, border, shadow, radius, and no padding either, because with no surface there is nothing to inset from and the host owns the spacing. A surface should be opt-in.

Two things follow from "I do not know what is behind me": controls take the glass treatment, which is designed for an unknown backdrop, and copy takes the higher-contrast translucent palette, because muted neutrals vanish over a photograph.

## Move destructive controls off the content, not just style them better

Every dashboard tile carried a delete button pinned to its top-right corner — which is exactly where the tile's own content (a StatCard's icon chip) sits. Because it overlapped arbitrary consumer content, it needed a backdrop to stay legible, and that hand-rolled backdrop is what later broke in dark mode.

The fix was not a better backdrop. It was to take the action off the content: a drop zone that appears only while something is being dragged, in a corner the component owns. That removes the overlap problem, the legibility problem and the always-armed-destructive-control problem in one move.

When a control needs a backdrop to survive the content underneath it, ask whether it belongs on that content at all.

## A half-faded drag source still hides the drop target

The convention of fading a dragged element to ~50% comes from drag interactions that have no placeholder. The moment you add a ghost showing where the item will land, 50% is too opaque: the source sits on top of the very thing the user is trying to aim at.

With a placeholder, the source should be nearly gone — 10% or removed from the flow entirely — and `pointer-events-none` so it cannot intercept drag events meant for what is beneath it. The browser's own drag image under the cursor already answers "what am I moving"; the source element's job is only to not be in the way.

## `pointer-events: none` on a drag source cancels the drag

Third instance of the same rule in one component, after hiding it and after unmounting it: **do not change how the drag source is hit-tested or rendered while a drag is running.** Opacity is safe. `display: none`, unmounting, and `pointer-events: none` all end the drag.

What made this one avoidable and still shipped: I added `pointer-events-none` speculatively, bundled into an edit whose actual purpose was the opacity change, and verified only the opacity. A change made "while I'm in here" gets no verification of its own, and this class of bug is invisible to synthetic-event tests.

Two habits that would have caught it: make the speculative addition a separate step, and when a rule has already bitten twice, treat any new line touching that same surface as needing the real-browser check rather than the test suite.

## A ref read during render needs to be state as well

`containerRef.current` is null on the first render, so a portal target read from it in JSX is null exactly once — and a ref assignment does not schedule a re-render, so nothing ever corrects it.

When a DOM node is *consumed by rendering* rather than only by handlers, capture it with a callback ref that also sets state. Keep the plain ref alongside if handlers need synchronous access.

## Group controls by where they live, not by what they do

I first made the section delete match the "Add Item" beside it, reasoning that sibling actions should share a treatment and a destructive one should not recede. Carlos then asked for the opposite: the section and row deletes should be `ghost`, matching the `+` on each row.

He is right, and my grouping was wrong. The relevant family is not "actions that sit next to each other" but **actions attached to a row or a section** — add an item, remove a row, remove a section. Those live in the margins beside content, and giving them the toolbar's bordered treatment put a column of chips down the left edge of every row. The toolbar is its own family and takes the surface variant.

Recorded as `ROW_ICON_VARIANT` with a comment saying it is a deliberate exception, so the next person does not "fix" it back.

## Shipping a prop without a demo control means shipping it unreachable

A batch of seven changes went in and the demo was not touched. Six were behavioural and showed up on their own, but `controlVariant` was a new prop with no control anywhere — invisible to anyone reading the docs, and untested by hand.

The rule that would have caught it: after adding a prop, diff the component's prop list against the playground. It is a two-line script, and it also surfaced that several *earlier* features — section reordering, drop-to-delete, undo/redo — had shipped with no example either.

A related trap in the same check: demo fixtures can silently disable a feature. Every item in the fixture was `single: true` and already placed, so the "Add Item" dialog had nothing to offer and never opened — the dialog work from the previous turn could not be seen at all.

## Drag placeholders need frozen geometry, and every path has to use it

Third time in this component: inserting a placeholder changes the layout, the layout change changes what is under the pointer, and that unmakes the placeholder. The cure is always the same — snapshot the geometry at drag start and resolve against it for the whole drag.

What made the row case harder than the section case is that there were three feeding paths, not one: `dragleave` clearing the preview, the insert index measured from live rects that the ghost had already displaced, and — the one I missed on the first pass — a *neighbouring* row claiming a pointer that had not moved, because adding a ghost to a full row changes its height and slides the rows underneath.

Fixing the obvious path is not enough when several converge. After removing one, ask what else reads live geometry during the drag, and freeze that too.

## Say when the harness cannot see the bug

I "verified" a flicker fix with a synthetic sweep, then ran the same sweep against the unfixed code and got an identical clean result. The harness could not see the bug in either direction, so the first result had proved nothing.

Running the check against the broken version is what exposes a blind test. It costs one extra run and is the difference between evidence and a green tick — and when it comes back blind, the honest report is "this needs a human", not "verified".

## An unchanged live-region string is not announced

Setting a live region to the same text it already holds is a no-op to a screen reader — so a user repeating an action gets told once and then hears silence, which reads as the action having stopped working.

Force it through by making the string differ, e.g. appending a space when the new message equals the current one. It costs one line and is invisible except to the people who need it.

## The accessible equivalent of a drag is grab / move / place, not arrow keys

Bolting arrow handlers onto a draggable element gives you movement with no way to say "I am moving this now" or "put it back". The model that works is a mode: `Enter` lifts (and `aria-grabbed` says so), arrows move a slot at a time, `Enter` places, `Escape` restores the layout captured at lift.

The Escape branch is the part that makes it usable rather than merely possible — without a way back, exploring the mode risks the user's layout, so they will not explore it.

## Frozen geometry stops feedback loops; hysteresis stops boundary chatter

These are two different problems and they need two different fixes.

A *feedback loop* is when showing the placeholder changes the answer about where the placeholder goes. Freezing the geometry at drag start breaks it, because the decision no longer depends on the thing it caused.

*Boundary chatter* survives that fix. The frozen bands and the rendered layout drift apart during the drag — rows collapse and grow as content moves — so near a frozen edge a pixel of hand movement flips the decision, and two candidates trade the target back and forth. The cure is a dead zone: the current owner keeps the target until the pointer is clearly out, a challenger must be clearly in, and in between nothing changes hands.

## Asserting the end state hides a flicker

I tested "the preview does not move while jittering across a boundary" by jittering and then checking the final state. It passed with the fix removed, because the sequence happened to end where it started.

A flicker is a property of the *sequence*, not the destination. Assert after every step. And the way I found out was the habit that has now paid twice in this component: break the fix, re-run, and require the test to fail.

## Test the feedback, not just the outcome

A palette drag added the item correctly and showed nothing while dragging — no ghost, no movement — so it read as "I cannot drag it". The test covering it dragged an entry and asserted the tile arrived, which passed the whole time, because the drop path did not touch the broken render gate.

Outcome assertions cannot see missing feedback, and for a drag interaction the feedback *is* most of the feature. Assert the intermediate state too: that the placeholder appears on `dragover`, that the source dims, that the target highlights.

## When a flag gains a second source, grep for every place it is read

`draggingId` meant "a drag is in progress" until the palette added `paletteDragId` as a second kind. I updated the branch that renders the ghost and missed the gate that decides whether to consider rendering it at all — one line above, in the same file.

Adding a parallel source for an existing condition is not a local change. Grep every read of the original flag and decide, at each one, whether the new source belongs there too.

## A class that renders nothing looks exactly like a class that renders subtly

`SidePanel`'s resize handle tinted with `group-hover:bg-{tone}-300/60`. The `/60` alpha variants are not emitted by the safelist, so the highlight never appeared — and because the handle is a 1px strip you only notice while hovering it, nobody had.

The check that finds these is grepping the *built* CSS for the exact escaped selector, not the safelist source and not the component. `group-hover:bg-blue-300` was present; `group-hover:bg-blue-300/60` was not, and only the second one mattered.

The cheaper habit is to avoid bespoke shapes at all: this handle now uses opacity over a solid `bg-{tone}-400`, the same treatment `SplitView`'s resizer uses, which is already proven and needs nothing added.

## Docstrings drift into being wrong, and get believed

`SidePanel` said "slides in from the right as a fixed overlay… because it uses `position: fixed` it never affects the page layout". It has always been `position: absolute`. The *behaviour* claimed was real — it does not reflow its neighbour — but the reason given was wrong, and the actual constraint it implies (needs a positioned ancestor, fills that box, not the viewport) was missing.

A wrong explanation is worse than none: it stops the reader checking. When touching a component, read its docstring against the code, not just the props.

## A CSS transition needs a frame at the starting value, not just a starting value

`SidePanel` closed smoothly and opened with a snap. The width came from `isOpen ? resolvedWidth : 0`, and on open `mounted` and `isOpen` both flipped in the same render, so the element was *inserted into the DOM already 320px wide*. There was no 0-width frame, so there was nothing to transition from. Closing looked correct only by accident: the element was already mounted and wide, so its width change had a real previous value.

The fix is a second piece of state — mount collapsed, then widen on the next `requestAnimationFrame`. Same shape as the deferred section-drag ghost in `SmartGridLayout`: the browser has to *paint* the from-state before it will animate away from it. Seeding that state from `isOpen` keeps an initially-open panel from animating in on first render, which would be a different bug.

Asymmetry is the tell. When one direction of an animation works and the other doesn't, the transition itself is fine — one direction is missing its start frame.

## "It works" on the default is half a test

`SidePanel`'s resize used `delta = startX - clientX`, which is only correct when the handle is on the panel's left edge. It shipped that way because `side` defaults to `"right"`, the demo opened on the right, and every manual check was on the right. Dragging the left-docked panel outward made it shrink.

Anything whose behaviour mirrors — a side, a direction, an axis, an RTL flag — needs the non-default branch exercised explicitly, in a test, because the default branch will always be the one you happen to look at. The same review pass found the inner container anchored to the wrong edge for `side="left"`, turning the reveal into a wipe instead of a slide: one unexamined branch tends to hide others.

## `transitionend` bubbles, so "the animation finished" is a claim you have to check

`SidePanel` unmounts itself when its closing width transition ends. Any transition on any descendant reports through the same handler — the resize handle fades its opacity on hover, and that transitionend would unmount the panel mid-close, making it vanish instead of sliding shut.

Any `onTransitionEnd` / `onAnimationEnd` used as a lifecycle signal needs both guards: `event.target === event.currentTarget`, and the specific `event.propertyName`. Without them the handler fires on events that have nothing to do with what it is waiting for.

## `ease-in-out` is why the animation still feels abrupt

After fixing `SidePanel`'s missing start frame the open still read as a snap at `duration-300 ease-in-out`. The curve was the remaining problem: ease-in-out spends its speed in the middle and arrives at full velocity into a hard stop. Drawer-style motion wants the opposite — move immediately, decelerate long (`cubic-bezier(0.32, 0.72, 0, 1)`).

Duration is the knob people reach for first and it is usually the wrong one. Slowing a bad curve makes it feel sluggish *and* abrupt.

## Grepping `dist/` for a class you just wrote proves nothing

The "check the built CSS" rule has a precondition nobody states: the build has to be newer than the edit. Checking `group-hover:opacity-60` against a `dist/index.css` from the previous day returns 0 hits, which looks exactly like the safelist bug it is meant to catch.

Two questions, not one. *Is the mechanism working?* — grep the old build for the sibling values already in the source (`opacity-40`, `-50`, `-80` were all there, so the scanner picks static literals up and no safelist entry is needed). *Is my new class emitted?* — that needs a fresh build; `npx @tailwindcss/cli -i src/styles.css -o /tmp/check.css` takes 300ms and answers it outright.

## `overflow-hidden` decides what a child is *allowed* to be

`SidePanel` clips its own width to animate open, so its resize handle — a child — could not be drawn outside the panel edge no matter what offset it was given. I spent a pass tuning `left-0.5` vs `-left-2` on an element that was structurally incapable of appearing where it was wanted.

When a decoration has to escape its container, the container's overflow is the first thing to read, and the fix is nearly always to lift the element out to a sibling and position it against the same ancestor. The cost is that its position now has to be *computed* rather than inherited — here `right: resolvedWidth` — and so does every transition the parent had, or it snaps into place while the parent animates.

## A grip is sized by where the pointer will be, not by what looks tidy

Shrinking the resize pill to a short centred `h-16` looked neater in isolation and was wrong: the edge gets grabbed at whatever height the pointer happens to be, so a grip visible only in the middle is invisible exactly when it is needed. Nearly-full-height (`inset-y-2`) is the correct shape for an edge affordance; centred pills belong on things grabbed at one known point.

## The demo renders source JS against built CSS

`react/demo/src/index.css` imports `../../dist/index.css`. Vite serves component *source* over `@fs`, so a class added to a component appears in the DOM immediately while the rule that styles it does not exist until `dist/index.css` is rebuilt. New markup therefore renders unstyled, which looks exactly like a broken component.

This invalidates the check I had been running: building `src/styles.css` to a temp file proves Tailwind *can* emit the class, not that the demo *has* it. The question the demo answers is `grep dist/index.css`, and the fix is `npx @tailwindcss/cli -i ./src/styles.css -o ./dist/index.css` — the same command `tsup.config.ts` runs on success. Any change that introduces a utility not already used elsewhere in the kit needs that rebuild before it can be looked at.

The tell was that `cursor-col-resize` worked while the fill did not: an old class behaving and a new class missing, on the same element, is a stylesheet-age problem and not a component problem.

## A ref cannot drive rendering, and a half-revert cannot test one

`SidePanel` tracked resizing in `isDraggingRef` and styled the grip from it. Refs do not re-render, so the pressed state could only ever appear if some unrelated update happened to flush first. Mirroring it into state fixes it; the ref stays for the mouse handlers and the width-sync effect, which run outside React's cycle and need the live value.

The test for it passed with the fix reverted, and the reason is worth keeping: I had only reverted the *read* (`isDragging` → `isDraggingRef.current`) while leaving the `setIsDragging` calls in place, so the re-render still happened and the ref was read at the right moment. Reverting a fix has to remove the whole mechanism. Half a revert re-tests the fix through its own remaining half.

## Assert against the theme, not against its output

The edit-layout button tests needed to say "this is styled as a glass button". Pinning the literal class string would have made them a second copy of the theme, failing on every unrelated palette change and passing for the wrong reasons.

Rendering a real `Button` with the intended variant and comparing classNames says the actual thing — *this control is styled as that variant* — and keeps working when the theme moves. Cheap to write, and the failure message points at the variant rather than at a diff of forty utility classes.

## Replacing a hand-rolled shell changes its tests, and that is the signal

Rebuilding SmartGridLayout's palette on `SidePanel` broke exactly two tests, both asserting the palette was gone immediately after closing. That was correct for an `aside` that returned `null`, and wrong for a panel that animates out — so the failure was the change reporting itself accurately, not a regression.

The repair should keep the coverage rather than delete the assertion: collapse to zero *and* unmount on `transitionend` checks more than the original did. A breaking test that gets weakened into passing is how the behaviour silently stops being covered.

## Two components doing the same job should share the vocabulary, not just the tokens

`SidePanel` took `Panel`'s surface variants (`elevated`, `tonal`, `plain`) while `SideMenu` took the sidebar family (`sidebar`, `floating`, `glass`). Both are a shell docked to an edge of a container; the only real difference is what goes inside. Two vocabularies for one shape meant `floating-glass` — the treatment that makes a docked thing read as a detached card — simply did not exist for panels, and nobody could ask for it.

The tell is a variant you have to *translate* at a call site. When the grid handed its `plain` to the palette, the palette had to guess a replacement, because "no surface" is a card concept with no docked-shell equivalent.

## Read a default off the theme instead of restating it

`inset` defaults to whether the variant floats. The obvious implementation is a list — `["floating", "floating-glass"].includes(variant)` — and it is wrong, because the theme already records that as `offset: "m-2"`. A second list is a copy that goes stale the first time someone adds a floating variant.

`inset ?? surface.offset !== ""` reads the answer from the source. The general form: before writing a predicate over variant names, check whether the token set already encodes the property you are testing for.

## A gap on the anchored edge does not read as floating

`SidePanel`'s inset first put air on all sides, then a smaller amount on the docked edge. Both were wrong, and the second failed twice over: too small to see, yet still enough to make the panel look like it had slipped off the wall.

A docked element floats by lifting off the edges it is *not* attached to. Keeping it flush against its own edge is what preserves the anchoring while the vertical gap does the lifting — which is what `SideMenu`'s floating variants look like, and why they read as deliberate.

The corner radius and the border follow the same rule rather than being separate decisions: round only the corners that face the content, rule only the edges that are not flush. Once the geometry is right, the decoration is determined by it.

## `overflow-hidden` does not reliably clip a backdrop filter

A rounded parent with `overflow: hidden` clips ordinary children cleanly, so it is natural to assume it clips everything. `backdrop-filter` is the exception: the filtered element paints into its own context, and the rounded clip leaves a visible nick at each corner. It is small enough to look like an antialiasing quirk, which is how it survived review.

The element being rounded has to carry the radius itself. `SideMenu` already did this — fill and blur on a dedicated absolute layer with `surface.radius` on it — and the comment there explains the stacking-context half of the reasoning. When two components solve the same visual problem and only one of them has the extra layer, that layer is load-bearing.

The general form: keep the fill on its own layer, put the radius on the layer, and let the content sit above it transparent. Then one container owns the corners and no section inside has to know they exist.

## A radius is a proportion, so it cannot have one default

`SidePanel` defaulted to `2xl` at every size. On the `xs` panel that is a bubble and on `xl` it is mean, and the generic `md` (6px) on a 420px panel reads as a rendering accident rather than a corner. Corner radius belongs in the size token table next to padding and type scale, not as a single constant.

## A playground control that always sends a value hides the default

The demo's Corner size control was seeded with a real value, so `radius ?? fallback` never once reached the fallback. Every configuration rendered rounded, including flush full-height ones, and the result was reported as a padding bug in the component — where there was nothing wrong.

Any control over an optional prop needs an explicit "unset" option that passes `undefined`. Otherwise the playground silently makes the component's defaults untestable by hand, and the first thing it hides is the interaction *between* defaults.

## An arrow's caret must clear the corner radius

`Popover`'s arrow is a rotated square centred on the panel edge at the caret x. Left free, near the panel corners the diamond's centre lands inside the rounded region and the arrow visibly floats off the curve. The caret needs an inset of `cornerRadius + 8px` before it is clamped to the viewport — the 8px is half the arrow plus breathing room. The inset depends on the *configured* corner, so it comes from the same token the panel uses to round itself; hardcoding a "small" inset is a bug that only shows at `rounded-xl`.

## Completing a leave animation before asking for it tests nothing

The phase machine (`closed → entering → open → leaving → closed`) only adds the `--leave` class *after* a close intent lands. A test that dispatches a synthetic `animationend` for the leave phase without first triggering close finds the component still in `open` and the assertion fails on the class list — even though the component is correct. The helper must be two steps: initiate the close (click the trigger, or call the dismiss path), *then* complete the leave phase. A one-step "close it" helper hides the contract and turns every fixture into a mystery failure.

## Virtual time never fires `animationend`, and CDP ignores the reduced-motion flag

Extending the GlassBackground lesson: under `--virtual-time-budget`, Chrome fast-forwards `setTimeout` but does not complete CSS animations — so a component that *unmounts on `animationend`* (DatePicker, Popover) is permanently frozen in its `--enter` class in a virtual-time DOM dump, while a real browser settles it in 300ms. And `--force-prefers-reduced-motion` is not honoured when the browser is launched over CDP: `prefers-reduced-motion` still reports false. Verify animation-driven state machines in real time (Playwright `waitForTimeout`), and force reduced motion with `page.emulateMedia({ reducedMotion: "reduce" })` — the CDP media emulation is the only path that flips both the media query and the computed `animation-duration`.

## `getBoundingClientRect` lies while a transform is running

The Popover's first placement measurement ran in the same layout effect that started the enter animation — and `getBoundingClientRect` reports the *transformed* box. During the 300 ms enter the overlay is `scale(0.93)`, so the geometry saw a 7 %-smaller panel: grow-aligned boxes missed the trigger's edge by up to 21 px, and the error was invisible in jsdom (no compositor, no transforms) and in tests (mocked rects). What made it subtle: the `ResizeObserver` never corrected it, because it watches the *layout* box, which never changed — only the painted box did. Measure layout (`offsetWidth`/`offsetHeight`) for placement maths, and the bbox fallback only for environments without layout. The same bug was latent in the DatePicker's overlay, which shares the 0.93 enter scale.

## A rotated-square arrow leaks a "rotated rectangle" over translucent panels

The Popover arrow is a 16 px square rotated 45° (a diamond) centred on the panel edge, so half the diamond sits over the panel. For opaque variants the overlap is invisible (same fill). But a translucent fill (glass, liquid-glass, tonal) composites a second time over the panel, so the inner half of the diamond shows through as a faint rotated rectangle sitting on the surface. The fix is to clip the diamond to the *outer* half only: an `overflow:hidden` window sized to half the diamond's visual span (SIZE·√2/2 ≈ 11.31 px for a 16 px square) with its inner edge exactly on the panel edge, and the diamond centred on that edge. The V still meets the edge without a gap, but nothing is painted over the surface. The clip window's corner-centre is the edge point, so the square's centre lands (d−8) px from that corner on each axis.

Related: a borderless panel (subtle/tonal/simple have `ring-transparent`) gives its arrow `border-transparent` too — a transparent V on a near-white tint is an invisible arrow. The edge-chrome `border` token is consumed *only* by the arrow (the notch uses fill+backdrop), so the borderless variants now hand the arrow the tone's own `border` colour: the tip reads as outlined while its fill still matches the panel exactly, so the join carries no colour step.

## The pointing axis is never clamped — a detached indicator's gap is the offset

The shared tooltip/popover geometry (`resolveTooltipPlacement`) clamps only the *caret* (parallel) axis; the pointing axis is always exactly `trigger.edge + offset`, because clamping it would break the trigger↔box adjacency the arrow/dot depends on. Two consequences, both verified against the code rather than assumed: (1) a detached "thinking-bubble" dot floats in a gap that is *always* the configured offset, so gap-shrinking size logic is defensive dead code — a jsdom test that tried to engineer a squeezed gap with a trigger that fits on no side found the box clamp on the caret axis instead, and the gap stayed at the offset; (2) the offset must be part of the *fit* maths (`spaceOn >= needsOn`), or a bubble-mode panel flips too late, once the dot no longer fits. The dot wears the panel's edge chrome (full circular border + fill + backdrop) so it reads as a bead of the same surface, and — being detached — it needs no notch: the panel edge runs unbroken, the real simplicity win over the speech-bubble arrow.

## jsdom's `relatedTarget` can be `window`, and `Node.contains(window)` throws

RTL's synthetic `fireEvent.mouseOut` / `mouseover` default `relatedTarget` to the **`window` global** (a plain object, not a `Node`) when the event has no real related target. Any handler that decides "did we leave the container" by calling `container.contains(event.relatedTarget)` throws `TypeError: Failed to execute 'contains' on 'Node': parameter 1 is not of type 'Node'` the moment that guard runs in a test.

The fix is a component-side guard, not a test shim: `const isInside = (t) => t instanceof Node && containerRef.current?.contains(t)`. It is also correct for a real browser — when the pointer or focus leaves the document entirely, `relatedTarget` is `window` too, so an unguarded `contains` is a latent production bug, not just a test artifact. Related jsdom quirk on the same component: a message's `removing` flag is `undefined` (not `false`) while the toast is live, so tests must assert `toBeFalsy()`, not `toBe(false)`.

## A new feature type collided with an existing domain type at the barrel

`react/src/types/Toast.ts` already exported a public **domain** type named `ToastAction` (the notification record's action). When the new Toast component named its own action prop's type `ToastAction`, the package-root `export *` produced a TS2308 ambiguous re-export. The domain type is the older, wider surface, so the *component* type yields: it is now `ToastMessageAction`. Rule: before adding a public type, grep the name across `react/src/types/` and the barrel — a domain-model type is never renamed to make room for a component one.

## Headless `--window-size` is not the inner viewport, and CDP input needs real button fields

Two harness traps that looked like component bugs: (1) `--window-size=1600,1000` actually ran against a **1600×913** inner viewport (87 px reserved), so coordinate-based CDP hover/swipe anchored to "1000" landed 87 px short and the "hover fans the stack out" behaviour appeared broken when it was fine. Read `innerWidth`/`innerHeight` and anchor input to a live `getBoundingClientRect`, never the launch flag. (2) `Input.dispatchMouseEvent` with `type: "mousePressed"` but no `button`/`buttons` fields synthesises a `pointerdown` whose `button` is not `0`, so a handler guarding `event.button !== 0` (or relying on pointer capture from a left press) silently drops the press. Pass `button: "left", buttons: 1`.

## `Emulation.setEmulatedMedia` prefersReducedMotion can be ignored; the CLI flag is the sure path

In Chrome 152 headless, `Emulation.setEmulatedMedia({ prefersReducedMotion: "reduce" })` left `--kt-duration` at `.3s` — the media query never flipped. Launching the browser with `--force-prefers-reduced-motion` made `matchMedia('(prefers-reduced-motion: reduce)')` report `true` and the built CSS collapsed `--kt-duration`/`--kt-removed-transform`/`--kt-removed-opacity` to `0s` while the cards still mounted at full opacity. So for reduced-motion verification the CLI flag is the reliable lever; `setEmulatedMedia` is not. (Nuances the earlier "CDP ignores the reduced-motion flag" entry — the CLI flag *was* honoured here, and the CDP media method *wasn't*.)

## Swipe-to-dismiss exit is two chained timers, so a mid-flight probe is a moving target

A committed swipe runs a `SWIPE_EXIT_MS` (300 ms) fly-out transform first, *then* calls the store's close, which starts its own `TOAST_EXIT_MS` (350 ms) removal window before the node is spliced. A probe that samples 400 ms after release therefore still sees the node with `data-swipe-out` + `data-removed` and `opacity: 0` — it has not yet left the DOM. The settled count (post-splice) is only meaningful after 300 + 350 ms. Plan verification probes around both timers, or assert the attributes mid-flight and the count late.

## `background-clip: text` hides the text under reduced motion unless the fill is restored

The Shimmer's glyph fill is a clipped background (`-webkit-text-fill-color: transparent` + `background-image`), so a naive `prefers-reduced-motion` guard of `animation: none` is not enough: the gradient either parks a bright band mid-sweep or, if the background is also removed, the letters vanish entirely (the fill color is transparent). The fallback must restore the paint: `-webkit-text-fill-color: currentColor; background-image: none;`. That works *because* the span's own `color` is the source of truth (`color: var(--shimmer-c, currentColor)`), so the solid fallback keeps the exact tone or inherited color — reduced motion reads as plain text, not a broken one.

## `currentColor` in a gradient is a tone-aware paint — one CSS path for inherit + 21 tones

Instead of 21 gradient class variants (each needing safelist entries), Shimmer sets the span's `color` from the tone's own Tailwind variable — `--shimmer-c: var(--color-violet-400)`, the StatusSpinner pattern — and builds the sweep gradient and its `color-mix(in srgb, currentColor 45%, white)` highlight out of `currentColor`. `currentColor` resolves to the element's own color, so inherit mode (no override) and every tone, in both themes, run through a single rule with no per-tone map to drift. The sweep itself is `background-size: 200% 100%` with the bright pass at the image centre and base color at both ends: `background-position: 100% → 0%` sweeps left→right and the loop boundary is invisible.

## Measuring the inner content, not the card root, silently killed the stacked deck peeks

The collapsed deck clamps every back card's *root* to the front card's measured height (`height: var(--kt-front-height)`), so that variable must equal the front card's **root** natural height. The first implementation measured the inner content div instead, on the theory that "the root is clamped, so read the content". That is backwards: the content div excludes the root's padding and borders (26 px for the default size), so the registry held 40 px while the front card actually rendered 66 px. The back cards — clamped to 40 px and translated up by 12/24 px — sat entirely *behind* the 66 px front card and the peek strips never showed (the deck read as a single toast). The fix is PrimeVue's `measureHeight` verbatim in spirit: flash the **root** to inline `height: auto`, read `getBoundingClientRect()`, restore — a plain rect on the root would report the clamp for a clamped card and the deck could never learn the real height. The flash is paint-invisible (it runs in `useLayoutEffect`, synchronous, before the frame) and resizes nothing the ResizeObserver watches (the content div), so it cannot loop. Side effect fixed for free: the fanned-out state (`height: var(--kt-height)`) now uses true root heights instead of the under-measured content heights.

## PrimeVue fades over-limit toasts in place; the kit slides them out along the deck axis

PrimeVue's only over-limit rule is `.p-toast-message:not([data-visible]) { opacity: 0; pointer-events: none; user-select: none; }` — the oldest card simply fades out at its rank slot, so a raised stack looks like the oldest toast vanishing into the deck. The kit keeps the same store semantics (no early eviction — sticky/long-life toasts survive and re-enter as the front cards leave) but gives the hidden state a transform: collapsed backs slide a full card height further along the deck's extension axis (`translateY(raise × (index·gap + 100%))`, keep the rank scale) and expanded backs slide past their offset (`offset-y + raise·100%`), so the FIFO step reads as "newest slides in at the corner, oldest slides out at the far end". The 100%-of-own-height distance is PrimeVue's own idiom for entry/exit distances (entry: `translateY(±100%)` off the corner edge; front removal: `translateY(∓100%)` back to it). Documented in the spec as a deliberate extension, not a PrimeVue parity gap.

## Pointer capture on the card root silently ate the close button's click

The card's swipe handler ran `event.currentTarget.setPointerCapture(...)` on the card root. The browser retargets the *click* that follows a captured pointer release to the capture element: a press-and-release on the × button delivered its click to the card root instead of the button, so the button's `onClick` never fired and the close button "did nothing" — in a real browser only. jsdom has no pointer-capture model, so `fireEvent.click(button)` tests passed while the real browser gesture died; the regression test can only assert the thing the browser keys off — that capture was set on `event.target` (the pressed element), not the root. The fix is PrimeVue's `t.target.setPointerCapture(t.pointerId)`: capture on the pressed element (which may be a deep child, even an SVG node) keeps the click on the pressed element while pointer events still bubble up to the root's move/up handlers, so swipe-from-body and close-by-button coexist. (Guarded with `?.` + try/catch — `InvalidPointerId` if the pointer already released; capture is a safety net, bubbling does the tracking.)

## A root-level overflow-hidden clip ate the hover seam bridge, collapsing the deck mid-gap

The fanned-out deck hangs a `::after` bridge off each card (`bottom: 100%`, `height: gap + 1px`) so the pointer crossing a gap between cards still counts as hovering the group — hitting a pseudo-element is dispatched to its *owner* element, so the container's `mouseleave` (the hover-expand wiring) never fires mid-gap. The glass card variant put `overflow-hidden` on the card root, and an absolutely positioned pseudo-element sitting entirely above the root's top edge is clipped by exactly that overflow — the bridge was 100% invisible, so any pointer path through a gap left the hover group and the deck collapsed. The fix is removing the class: the collapsed deck's clamp is the stylesheet's own `overflow: hidden` rule scoped to the clamped state (collapsed backs), not the variant, and nothing in the glass chrome spills the root's border box (specular overlay is `inset-0` with a matching radius, content sits inside the padding). Regression guard is a class assertion (no `overflow-hidden` on the root for any variant) — jsdom cannot assert clipping geometry. The same trap applies to any hit-region helper (bridge, halo, invisible affordance) implemented as a pseudo-element of a clipped ancestor.

## Ported modules: build on the kit's language, not the source's

`modules_to_implement/` arrived as another project's Vue SFCs on primevue + chart.js + Tauri. The port rule that kept every one cheap: treat the source as a spec, not as code to paste. Every module was re-drawn in kit parts — `Panel` for the surface (cards get the standard `variant`/`tone`/`padding`/`corner` quartet for free), the kit chart engine for the donut (`Chart.Pie` + `innerRadius`; a native SVG `stroke-dasharray` donut in Vue, which has no chart engine), `MultiToggle`/`Pill`/`EmptyState` inside ActivityFeed, `DropdownMenu`/`UserAvatar`/`ScrollArea` inside Chat. What was genuinely *wrong* in the sources got fixed on the way in: the feed's `variant: 'warning' | 'error'` vocabulary became plain `tone: TrueColor` with `category` for filtering; the cards' hardcoded colors became tone-only; Tauri `invoke` became a pluggable `ChatStorage`.

Two rules the shared `common/chat/` layer leaned on: framework-free modules (types, storage adapters, SSE stream, the XSS-safe markdown) live in `common/` behind re-export stubs — `@source "../../common/**/*.ts"` means classes literal in those files stay Tailwind-visible — and paging is OData-shaped (`$top`/`$skip`/`$count`) end to end, so the localStorage adapter and a REST server are the same contract. Chat's window (`keepInMemory`) keeps only a slice of the transcript in memory and pages the rest, with an index-only rail so one big JSON blob is never parsed to draw a list.

## The outlined track's border got eaten at segment zero

ActivityFeed started passing its own surface `variant` into `MultiToggle`, so the `outlined` track (a real 1px `border`) finally saw heavy use — and the active pill at index 0 appeared to cut the track's left border. The border was never actually covered (a red `border-color` showed through everywhere); the track had only 2px of horizontal padding, so the pill's inset, its shadow halo, and the focus ring's edge all landed within a pixel of the border, and on scaled screens the antialiasing smeared the 1px line into the pill's glow. The fix was geometry, not paint order: the track's horizontal gutter went from `p-0.5` to `px-1` (4px), with `CONTAINER_HORIZONTAL_PADDING` following, so every control inside an outlined track keeps 3px of clean space from the border. Debugging note: when `browser_evaluate` is off, `document.title = JSON.stringify(measurement)` inside a suspect effect turns the page title into a console — and a temporary `border-color: red` answers "covered or obscured?" in one screenshot.

## i18n sweep backlog — components still shipping hardcoded strings

The catalog pattern is proven end to end (Table, PagedPanel, TagPanel,
SmartGridLayout…): strings live under `components.<name>.*` in
`common/i18n/builtIn/{en,de,es,fr,pt}.ts`, components read them through
`useKitT()`, and the dead-key guard (`src/i18n/catalog-consistency.test.ts`)
fails any key that is added but not wired. What is left, per scan of attribute
strings in files with no `useKitT` (counts are attribute-visible only —
button labels and live-region narration need reading the file):

- SplitView (8), Chat (4), TagPicker (3), Stepper (2), StatPager (2), DynamicFormField (done),
  SideMenuLayout (2), ScrollArea (2), Picker (2), MeterGroup (2),
  ActivityFeed (2), SmartInput, SmartGridTileBoundary, MultiProgressBar,
  MarkdownEditor, DropdownButton, ColorSwatches, Carousel.

Known shortcuts to take on the way: StatPager can reuse the
`kit.pagedpanel.previousPage/nextPage` keys verbatim; ColorSwatches' own
aria strings ("Colour swatches", "Collapse colours") belong to its pass;
`PANE_EMPTY_STATE_SIZE` should be swept alongside (other EmptyState
embedders: Table, Carousel, Chat, Accordion, SplitView, Stepper, MeterGroup,
MultiProgressBar, ApiErrorState, SmartGrid*, InfiniteScrollPanel).
SmartGridLayout's pass added the how-to docs too — the `/i18n` page's
`KitOverrides.tsx` example shows users translating any of this into their
own language via user-catalog keys; component pages' i18n topic should
reference that pattern, not re-teach it.

## The kit's defaults are one story - new components inherit them
- Surface default: **`elevated`** (what Panel ships). Tone default:
  **`blue`** - the kit's alias colour, so a `tonal` wash draws blue and
  every focus ring carries the accent without anyone choosing it. The
  entry style inside a card is **`auto`**, resolved through
  `INPUT_VARIANT_FOR_SURFACE`, never hand-picked.
- DynamicFormField was the last holdout (`outlined`/`neutral`/`flat`);
  a component whose defaults disagree with Panel's reads as a different
  product at every nesting depth. If adding or re-passing a composite
  and its defaults are not elevated/blue/auto, that is the bug.
| 2026-09-01 | Design | Kit defaults are a contract: surface `elevated`, tone `blue` (so `tonal` washes are blue by default), entry `auto` via `INPUT_VARIANT_FOR_SURFACE`. Inherited, not re-decided, per component. | DynamicFormField |
| 2026-09-21 | Design | Where a component separates surface `tone` from accent `color`, the ACCENT defaults to the kit blue even when the surface tone stays neutral — a plain Table highlights in blue, not gray; washes stay keyed to `tone` so the chrome keeps its quiet default. | Table |
| 2026-11-17 | WebKitGTK / Perf | **A layout animation is a measurement driver: anything observing the resized subtree is inside the animation's frame budget.** A `width`/`height` transition relayouts the flex row every frame; `ScrollArea`'s ResizeObserver then ran four forced-layout reads + three fresh-object `setState`s per frame, and `PageBodyLayout`'s `min-width: fit-content` re-measured every zone's content recursively — the collapse itself drove the measurement that made the collapse expensive on WebKitGTK 2.52. Fixes that keep the visual contract: `contain: layout style` (never `paint` — popovers/pickers render outside the box and paint containment amputates them invisibly) on the animating shell and every `data-page-region`; one swept property per shell (the rail's inset moved to an inner element inside the containment); an additive `motion="slide"` that takes the final flow size in ONE layout and counter-animates `transform`+`opacity` (composited on HTML elements — never `scaleX`, it distorts glyphs); value-guarded `setState` + field-deps + ref-stable `ResizeObserver` subscription + rAF coalescing in `ScrollArea`; a double-rAF enter chain replacing the `offsetWidth` flush in `SidePanel` (a transition needs two computed styles — one committed frame gives that without a read; the old flush landed inside other panels' animations). `prefers-reduced-motion` is read at render (inline `transition` can't be media-query overridden — the `Progress` lesson) and yields instant open/collapse AND immediate unmount, since `transition: none` means no `transitionend` will ever come. | SidePanel, WorkflowTrackerRail, PageBodyLayout, ScrollArea, Theme.ts |
| 2026-11-17 | CSS | **Custom properties inherit downward only — an element can never publish a variable to an ancestor's `calc()`.** `PageBodyLayout`'s zone floor wants `calc(var(--page-zone-min-left) + …)` computed on the row, but the widths are owned by the zones. The compromise that keeps both lessons ("floor the row", "the layout must not own what its children own"): the ZONE (docked `SidePanel`, collapsible rail) performs one direct style write of its own already-known number onto `[data-page-row]` via `closest()` in a `useLayoutEffect`-adjacent effect — zero measurement, zero state in the layout, cleanup on unmount so a closed panel stops flooring the row. A zone that publishes nothing contributes its `0px` fallback and still holds its width as a `shrink-0` flex item. | PageBodyLayout |
| 2026-11-17 | Cross-kit | **The Vue `SidePanel` is knowingly behind the React one** (divergence recorded, not silently fixed, per task constraint): `vue/src/components/SidePanel.vue:140` still animates `transition-[width] duration-300 ease-in-out` — it never received the shared `PANEL_SLIDE_*` curve, has no `motion` prop, no containment, and its mount handoff keeps the measure-then-rAF pattern. `common/theme/Theme.ts` gained the shared pieces (`PANEL_MOTIONS`, `prefersReducedMotion`, `getSurfacePaddingPx`) so a Vue port needs component work only. Vue's suites were run after the `common/` change and are unchanged (5 failures identical to `HEAD`). | vue SidePanel.vue |
| 2026-11-17 | Component | **A capped in-memory list gets the same two tails as a paged feed — and freezes its cap from a first-page measurement.** `WorkflowTrackerRail`'s nested sub-steps (an agent run's tool calls, easily dozens) fold past `maxVisibleSubSteps` behind `subStepLoadMode`, mirroring `ActivityFeed`'s `loadMode`: `"scroll"` reuses the shared `useInfiniteScroll` with a sentinel inside a `ScrollArea`, but the box has no caller-known height (rows wrap, and the sub-steps arrive as one array, not pages) — so the cap is the first page's measured `offsetHeight`, recorded once in a `useLayoutEffect` guarded to non-zero, before the cap is applied; appended pages then scroll inside the frozen height instead of pushing the rail open. `"button"` (and any scroll-mode render without an `IntersectionObserver` — the honest degrade: no scroller to watch) reveals the slice behind Show more/Show less, folded back to the cap. The reveal is a synchronous slice bump (`visibleCount` state keyed to the step's mount), so appending rows never un-caps the box, and shrinking data clamps at the slice. | WorkflowTrackerRail, NestedSubSteps, useInfiniteScroll |
| 2026-11-18 | Component | **A newest-first capped list anchors the VIEWPORT, not the scroll box — and follows appends only at the tail.** `WorkflowTrackerRail` sub-steps default to `subStepOrder="reverse"`: the first page is the LAST `maxVisible` rows (the live tail), the frozen-height box opens at the bottom, and the reveal direction is up — so the infinite-scroll sentinel moves to the head of the list, and prepending a page must shift `scrollTop` by exactly the `scrollHeight` growth (capture before the reveal, apply in the same component's layout effect keyed on the visible count) or every revealed page jumps the rows under the reader down by one page. Appended live rows: at the bottom, pin to the bottom; scrolled up, slide the loaded window by the append delta so the reading position holds. The button tail counts what it adds (`Show {count} more`) and pages `maxVisible` at a time — revealing the whole 100-row backlog on one click defeats the cap. One-line `min-w-0 flex-1 truncate` labels: in a box this narrow, a wrapping row's longest unbreakable token drives the table's min-content width and the scroller clips sideways past it. | WorkflowTrackerRail, NestedSubSteps, ScrollArea |
| 2026-11-18 | CSS / Layout | **A `display: table` content wrapper sizes from descendants' min-content — a `truncate` label cannot fight it from inside.** `ScrollArea`'s content is `table min-w-full`: one long unbreakable token in any row (a file path in a sub-step label) sets the table's min-content width past the viewport, and the rows then render past the card — `overflow-x: hidden` on the viewport makes it invisible clipping/scroll offset, `horizontal={false}` stops the bar but not the geometry; the only reliable cap is pinning the table itself: `contentClassName="table-fixed w-full"` (fixed layout + width, not min-width — fixed layout still honors max-content when `width: auto`). The symptom to trust is `scrollWidth > clientWidth` on a scroller that renders no bar, and text hanging out the panel's PADDING edge in a screenshot. | WorkflowTrackerRail, ScrollArea |
| 2026-11-20 | Cross-kit | **Panel's `pulse` attention state is React-only; Vue knowingly lags** (the 2026-11-19 `active` row records its own; same scope rule). `react/src/components/Panel.tsx` gained `pulse?: boolean` — the Pill's inward glow at container scale: `.panel-pulse` in `react/src/styles.css` animates an **inset** box-shadow swell (`0 → inset 0 0 10px 3px @38%` at 55%, 2s ease-in-out infinite) from the section's own rim, re-compositing the five `--tw-*-shadow` variables inside every keyframe so the variants' resting `shadow-xl`/rings and the `focus-visible` inset ring survive. Inward is not a detail: an outer halo is sheared by the Panel's `overflow-hidden` (the rim lesson again) and paints over neighbours, while an inset shadow is the element's own paint — clipped to the border-box, following the corner radius, immune to the clipping. Hue rides inline `--panel-glow`/`--panel-glow-dark` custom properties from the accent rule (`borderColor ?? tone ??` kit blue — so a selected-and-pulsing card's rim and glow always agree): keyframes stay colour-agnostic, **zero safelist work**, dark rides `-300` a step brighter. `disabled` wins over the pulse — deliberately unlike the rim: selection is information, a pulse is a demand. `panel-` joined `CONTRACT_PREFIXES` in `styles.contract.test.ts` (the `pill-` precedent) so the raw hook cannot ship ruleless. `vue/src/components/Panel.vue` is untouched: no `pulse` prop; a Vue port needs only the prop, the class and the two custom properties — the keyframes live in the shared stylesheet, not the component. | Panel.tsx, styles.css, styles.contract.test.ts |
| 2026-11-19 | Cross-kit | **Panel's `active` selection state is React-only; Vue knowingly lags** (divergence recorded, not silently fixed, per task scope). `react/src/components/Panel.tsx` gained `active?: boolean`: a 2px inset outline rim (`getSurfaceActiveTokens` — `outline-2 -outline-offset-2 outline-{c}-500 dark:outline-{c}-400`; an outline because `border-2`/`ring-2` would fight the variants' resting width classes for one property and an outer ring is clipped by the Panel's own `overflow-hidden`) plus a variant-aware fill swap — tonal/simple take `tonalBg`, glass/default `glassBg`, liquid-glass `liquidBg`, the pale rest `subtleBg` — so no variant flattens onto one wash. The hue follows the accent rule (`borderColor ?? tone ??` kit blue), an explicit `backgroundColor` beats the fill while the rim still ignites (caller's paint wins over state; selection stays legible), the rim survives the disabled veil, and `data-active` is the caller's CSS hook — Panel adds no ARIA, the caller owns `aria-pressed`. `vue/src/components/Panel.vue` is untouched: no `active` prop. A Vue port needs the same nine-branch fill map, the rim OUTSIDE `getSurfaceTransparencyClasses` (fills go inside — a plain `bg-*` outside it competes with `ui-surface-fill` for `background-color`), and the two safelist shapes, which the shared generator already emits (`outline-{COLOR}-500`, `dark:outline-{COLOR}-400`). | Panel.tsx, Theme.ts, generate-safelist.mjs |
| 2026-11-24 | Cross-kit | **The field family's `backgroundColor` fill override is React-only; Vue knowingly lags** *(superseded 2026-11-25: the prop is `fillTone`/`inputFillTone` now — see the row below; the mechanics and the Vue gap are unchanged)* (divergence recorded, not silently fixed — the same scope rule as the Panel `active` and `pulse` rows above, and the caller chose React-now deliberately rather than by omission). The shared half is already in place: `common/theme/Theme.ts` carries `InputVariantOptions.backgroundColor`, `fieldFillFor(variant, hue)` and the re-hued `ghostFillShades(hue)`, and the Vue fields call that getter directly (`Input.vue:183`, `Select.vue:195`, `InputGroup.vue:145`, `SmartInput.vue:136`) — so a port is component work only: declare the prop in each `defineProps` beside `variant`, add it to those four options bags, and thread it through the wrappers that forward `variant`. Untouched today: no Vue prop, no Vue test, no Vue demo control. The contract that has to travel with the port lives in `react/src/theme/inputVariants.test.ts` (`field background override`) — byte-identical output when the option is absent, fill-and-nothing-else when present — and because it asserts against `common/`, a Vue pass that leaves the React suite unchanged is the proof neither side moved. | common/theme/Theme.ts, react field family |
| 2026-11-24 | Cross-kit | **`SidePanel`'s `subHeader` strip and `headerPills` slot are React-only; Vue knowingly lags** (divergence recorded, not silently fixed — the same standing rule as the 2026-11-17 Vue-`SidePanel` row: the Vue component is the legacy port and porting it is component work, not decision work). React gained a `flex-none` non-scrolling strip between the header and the scroll container (`data-sp-sub-header`, strip padding off the `size` token — header `px`, tighter `py`, the Modal tabs-strip precedent) and a pills slot in the header's right cluster, `[collapse] [headerActions] [headerPills] [close]` (`data-sp-header-pills`, centred with the close button by `items-center` siblinghood, no per-size optical code). Both live inside `data-sp-content`, so collapsing hides them with the blanket `inert` + `opacity-0` for free. Vue has neither; its `footer` already matches — sticky in both kits. A port is one named slot between the header and body divs and one before the close `IconButton`. | vue/src/components/SidePanel.vue |
| 2026-11-25 | Cross-kit | **The rename the 2026-11-24 row above predates:** the field-family fill override is `fillTone` on the six controls that *are* a field and `inputFillTone` on the eight that *have* one (`Picker`, `TagPicker`, `Combobox`, `SmartInput`, `DatePicker`, `KeyValueArrayField`, `DynamicFormField`, and `VariablePicker`'s search field — a new prop there, since its card fill was never its problem). `Panel`, `StatCard` and `MultiSelectPanel` keep `backgroundColor`: the card fill and the field fill are two different decisions and the two names are what keeps them so. Vue is still behind by exactly the same list — no Vue prop, no Vue test, no Vue demo control — and now behind on the *vocabulary* as well, which a port has to adopt rather than translate: a Vue `Input.vue` that declares `backgroundColor` would read as a card fill to anyone who has also opened `Panel.vue`. The portable half is `react/src/components/fieldFamilyFillContract.test.tsx`, which asserts the rule across all sixteen controls against `common/` and is the thing a Vue pass has to leave untouched. | react field family, Theme.ts |
| 2026-11-26 | Cross-kit | **A `MultiToggle` separator pays its own way — the item `gap` is cancelled on both sides of the rule.** The component gained three independent knobs, ported identically to both kits: a `{ type: "separator" }` option (as many as a row needs; not a radio, no keyboard step, no segment slot, `value` optional), `gap` (px), and `separatorPadding` (px, `DEFAULT_SEPARATOR_PADDING` shared in `common/theme/multiToggleMotion.ts`). The spacing model is the lesson: `gap` rides the track's flex `column-gap` — a flex gap structurally *cannot* touch the first or last child, so "don't impose it on the edges" needed no code — and the separator cancels it with `margin: -gap` left and right, so the only space around a rule is its own padding and a neighbour never pays gap *plus* separator. The rule is `role="separator"` + `aria-orientation="vertical"`, a `w-0 border-l` hairline in the surface's `divider` token with a per-size `my-*` inset. Two consequences to remember: the even-segment indicator maths (`100% / count`) only holds while nothing breaks the evenness, so a separator or a gap flips the pill to the measured-segment path (`usesFreeFlowLayout`); and `background={false}` skips `getSurfaceVariantClasses` *and* takes the solid text pair regardless of the track variant — a trackless group's copy sits on the page, not on a surface. | MultiToggle (React + Vue), multiToggleMotion.ts |
| 2026-11-26 | Cross-kit | **`ActivityFeed`'s row state hues are React-only; Vue knowingly lags** (divergence recorded, not silently fixed — the caller chose React-now, and it is the same scope rule as the field-family `fillTone` row above). React's feed gained `rowHoverTone` / `rowActiveTone` on the component and `hoverTone` / `activeTone` on the item, both pass-throughs to the row Panel's `hoverColor` / `activeTone`; `FeedRow` hands them over only when the chain produced a hue, so a feed that names nothing keeps Panel's neutral veil and blue-floor selection byte-identical. It also starts passing `pulseTone={item.attentionTone}` beside the `borderColor` it already passed: `activeHue` now prefers `activeTone`, so without that second hand-off naming a *selection* hue would have quietly repainted the *urgency* glow — the two messages parting is exactly the licence `pulseTone` exists to grant, and with no new prop set both still resolve to `attentionTone`, which is why the pre-existing `attentionTone` test is the no-regression proof. The hand-off is gated on the state too — `activeTone={item.active ? activeHue : undefined}` — because `pulseHue` rides `activeHue` and, unlike the hover follow, Panel does not gate that chain on `active`: the first browser pass found a row nobody had selected pulsing in the feed's selection hue, which is exactly the class of bug jsdom cannot see (no `:hover`, and a glow that lives in a custom property). A hue is not a state, on the glow as on the hover. Nothing in `common/theme` moved: the emitted shapes are the theme's `--ui-surface-color` / `--ui-surface-alpha` hover pair and the `outline-{hue}-{step}` rim, both already safelisted across 21 tones, so `generate-safelist.mjs` and `themeSafelist.test.ts` gained nothing — the feed's hover is invisible in jsdom, so the browser is where a hue is *seen* and the test is only where it is *said*. Vue is behind by exactly that list — no prop, no test, no playground control — and the gap is structural, not cosmetic: `vue/src/components/Panel.vue` has `hoverColor` but no `activeTone`, and its `activeHue` is `borderColor ?? tone` with no follow at all, so a port is `Panel.vue` work first (the prop, then the gated `active ? activeTone : undefined`) and `ActivityFeed.vue:487-493` / `:544` after it. The portable half is the React test list in `ActivityFeed.test.tsx` (`row hover and selection hues`), which a Vue pass has to leave untouched. | react/src/components/ActivityFeed.tsx, vue/src/components/Panel.vue |
| 2026-11-26 | Cross-kit | **`ActivityFeed`'s `fullHeight` is React-only; Vue knowingly lags** (divergence recorded, not half-fixed — same scope rule as the row-hue row above, and this time the lag is cheap rather than structural). The prop is one word of kit vocabulary doing one job — fill a parent that already has a height — and the recipe was not invented here, it is `Table`'s: `flexBody` on the `Panel` (body section becomes `flex-1 flex flex-col min-h-0`), `h-full min-h-0` on the card root, `flex-1 min-h-0` on the card column *and* on the `relative` body wrapper, a `ScrollArea` on `h-full min-h-0` in the body slot. Three existing rules had to be respected rather than re-decided: the Loader stays a **sibling** of the scroller (an `absolute inset-0` overlay inside a scroller scrolls away with the content — the Table's rule, already the feed's shape for `maxHeight`); the Load-more tail stays outside it, so `flex-1` on the body pins the button to the card's bottom instead of letting it drift after the rows; and `Panel`'s `scrollable` goes `false` **only** under the prop — the body section carries `overflow-auto` by default, which under a stretched card is a second scroller competing with the feed's, and `undefined` is passed otherwise so a feed that never asks renders byte-identical. Two rules inherited, not invented: `maxHeight` **wins** the body (`const fill = fullHeight && maxHeight === undefined`, verbatim `MemoryLibrary.tsx:55`) — a cap the caller chose is not demoted to a floor, which is why `Gantt` may turn `height` into `minHeight` and this may not: there `height` *is* the canvas, here the cap is a deliberate ask (and the playground has to release the cap for the fill to be visible at all). And **filling counts as a scroller**: `infinite` gained `|| fill`, because a feed filling a parent has a real viewport to watch — omit that half and scroll-mode paging silently degrades to the button in exactly the layout that most wants it. `Panel` needed no change (`flexBody` already existed, `Panel.tsx:1143,1156`), and the root's `overflow-hidden` (`:1276`) is precisely why a bare `h-full` is not an answer: without a scroller it turns a long feed into a silent clip. Nothing entered the build — `h-full`/`min-h-0`/`flex-1` are utilities `Table` already puts on those same elements, so `generate-safelist.mjs` and `themeSafelist.test.ts` gained nothing. The Vue port is the stretch chain alone: `vue/src/components/Panel.vue` already has `flexBody` (`:68,270,607,617`) and `vue/src/components/ActivityFeed.vue` has no `maxHeight` at all, so there is no cap for it to disagree with — and Vue's own `Table.vue:1461-1477` runs the `overflow-y-auto` shape rather than a `ScrollArea`. The portable half is the React test list in `ActivityFeed.test.tsx` (`full height`), which a Vue pass has to leave untouched. | react/src/components/ActivityFeed.tsx, vue/src/components/ActivityFeed.vue |
| 2026-11-26 | Docs-app | **A prop documented at word 880 of a wall is a structure bug, not a wording bug** (found by the reader, not by me: "*the api part seems broken and does not follow the playground example*"). `ActivityFeedPage` documented its API as one ~893-word, 1211px-tall `<p>` — and imitating the page above you in the same file is how that survives: only **5 of 144** pages do this, while **76** use the house `PropsTable` (Prop / Type / Default / Description), which is also what `Table` does. The fix was never to re-word the wall; it was to count the adoptions and then join them — three tables (card 19 rows, item 12, sub-item 5) **in the playground's own control order**, so the row a reader hunts for after flipping a toggle is the row they land on, `maxHeight`/`fullHeight` directly under the paging props. Two traps worth recording. (1) `PropsTable` ran `decodeDocEntities` on `description` **only** — a `default` of `"the card&rsquo;s tone"` printed its nine characters next to a description that decoded the same text; the file's own comment claimed the decoder lived "at the one place the strings are rendered", which was true of one of its **two** string columns, so both go through it now (`type` stays verbatim — a type expression is code, and `&lt;` there means the three characters). A shared renderer decoding *some* of its own columns is the kind of asymmetry that quietly teaches callers to avoid entities everywhere. (2) The "wall" a probe reports can be a stale reading: my first pass measured a 352-word `<p>` under **Playground**, and a second probe found none — the dev server was HMR-ing under the read (another session edits this tree). Measure structure on a cold `page.goto`, or over a `vite build`, before believing a number; and note the playground's footer prose really is 363 words (the house median across the 116 playgrounds is ~100–150, and the only longer one has far more controls) — pre-existing, recorded, and deliberately not mine to rewrite under this change. | react/demo/src/kit-docs/components/activity-feed/ActivityFeedPage.tsx, react/demo/src/kit-docs/shared/A11ySections.tsx |
| 2026-11-28 | Design | **The copy button must never claim row height — the reveal lives out of flow.** A details panel showed its copyable rows taller than their plain neighbours: the copy `IconButton` sits in the value cluster, a flex line, and its 28–40px `box` is always the tallest item there, outranking the 16–28px text line it annotates. React's "hidden" wrapper (`max-w-0 overflow-hidden`) collapsed *width* only — a clipped element still claims its content's height — and Vue's `opacity-0` button claims both, so neither reveal was the culprit, the flow was. Both kits now centre the button `absolute right-0 top-1/2 -translate-y-1/2` on the cluster and leave an empty (therefore zero-height) spacer as the only copy-related element in flow: React animates it `w-0` → button-box+gap beside the button's fade (the old `max-w` + `ml-2` reserved exactly that total, per size), Vue keeps the static spacer that already reserved the same width through the cluster's `gap-1`. Two consequences worth pinning: an absolutely placed invisible button is still hit-testable, so the closed state needs `pointer-events-none` — the overflow-clipped wrapper could not be clicked by definition, an absolutely placed one can (React-only, Vue always kept its hidden button clickable by design); and because the spacer is an empty div the row line is decided by text alone in every state, which is what the new both-kits tests pin (button parent `absolute`, sibling spacer an empty `w-0`/`w-8`). | InfoRow |
| 2026-11-28 | Design | **A value-as-pill is chrome, not a value type — copy keeps writing the raw string.** A caller who wants a chip-value ("current", "wal") had exactly one bad option: pass a styled node as `value`, which drops the copy button because the node channel has nothing to serialise. `showAsPill` + `pillTone` + `pillVariant` (both kits; defaults are Pill's own `blue`/`soft`, deliberately independent of the row's `tone` — that paints interaction wash, this paints content) wrap the *same measured value span* in a `Pill`: copy semantics byte-identical, booleans localise to Yes/No *then* pill, and loading/error/`—`/sub-items (the Vue `#value` slot) stay plain. Three mechanics made it. (1) Height parity with the copy-button row above: the pill size **derives from the row** (`md→sm` etc., a table pinned by tests in both kits) so its box equals the value line (16/20/24/28px) at sm–xl — the `xs` row is the single documented ≤3px exception, Pill's floor being `h-4`. (2) The shrink chain needs `maxWidth="100%"` on the Pill: Pill's own label span gains `truncate` only when `maxWidth` is set, and without that `overflow-hidden` the inner value span cannot shrink inside the two nested inline-flex layers. (3) Colour ownership: pill mode suppresses the row's value-colour class (the tone paints text — no two `text-*` classes race on one span) while a caller `valueClassName` colour still wins; `wrap` is ignored, a pill is one line. The tooltip anchors the **span**, not the pill — `Pill(TooltipWrapper(span))` is the only nesting where the focus handlers land on the element the truncation tooltip measures (and clone). Vue kept a single copy of the span markup via a `ValueShell` internals-local (renders `Pill` or the bare slot fragment — never a wrapper span, `display:contents` and friends would break the flex-item min-width): four copies for tooltip×pill is exactly the drift the view object exists to prevent. | InfoRow, InfoRowContent.vue |

## A Panel cannot be positioned by its caller - position a shell around it

`Panel`'s root carries `relative` for its own chrome layers. A caller adding
`absolute` in `className` does not reposition it - `relative` and `absolute`
in one class list resolve by stylesheet order, not intent - and the "popup"
lands in flow and simply sits there. Popups go through the portal pattern:
a fixed-positioned shell div (portal root, `useAnchoredPopupPosition`) with
the Panel inside as a plain block. Table's toolbar menus are the reference.

## Safelist gaps are invisible failures
- A component can ship the *right* dynamic class (`bg-{tone}-100/80` from
  `panel.tonalBg`) and still paint nothing: Tailwind only emits what
  `scripts/generate-safelist.mjs` declares, and the 100-series alpha ramp
  skipped `/80` — so the `tonal` variant rendered untinted **kit-wide**
  (Panel included) with a byte-perfect DOM. Symptoms: "the tint doesn't
  apply" while every test passes and `container.className` is correct.
- Debug path that cracked it: a static `.html` in `react/demo/` linking
  `/src/index.css` renders the raw class through the *demo's* Tailwind —
  if it tints there but not in the kit, the gap is in `react/dist/index.css`
  (kit build), not the component. `grep 'bg-violet-100\\\\/80' dist/index.css`
  matching only `group-hover:` variants was the tell.
- Rule: any new `palette.*` shade/alpha used by a component must land in
  the safelist script + regenerated + `npx @tailwindcss/cli -i src/styles.css
  -o dist/index.css`, or it does not exist.

## A virtual scrollbar must follow what can scroll, not the overflow area
- `ScrollArea` hides the native bar and draws its own from
  `scrollWidth - clientWidth`. A `SideMenu` grew a thin horizontal bar inside
  its item list — and only in `floating`/`floating-glass`, because
  `borderSides: "all"` leaves the panel 2px narrower than the flush variants
  while the list's content box (`table min-w-full`) honours the widest row's
  min-content: a `shrink-0` nowrap badge, a nested row without `w-full`.
- `overflow-x: hidden` on the viewport does **not** fix it: `scrollWidth`
  reports content clipped by `hidden` exactly as loudly as content that
  scrolls, so the bar keeps drawing over an axis with nothing to scroll.
  `table-layout: fixed` fails for the same reason — both measured live in
  headless Chrome, where the overflow stayed at 190px with the bar still up.
- Fix: the region declares its axes. `horizontal={false}` clamps `overflow-x`
  **inline** (a class would fight the viewport's own `overflow-auto` in the
  cascade and could lose, leaving an axis that scrolls with no bar on it),
  skips the x measurement, and renders no bar at all — a `role="scrollbar"`
  that scrolls nothing is a lie to the pointer and to a screen reader alike.
- Rule: a one-axis scroll region passes `horizontal={false}`. Proving it needs
  real layout: assert the overflow is still there (`scrollWidth - clientWidth
  > 1`) while the bar element is absent. jsdom reports no overflow at all, so
  a green test there proves nothing about this class of bug.

## A clickable container has to decide whose click it is

- `Panel` already took `onClick` and already auto-lit `hoverable` from it, so
  the gap was never the handler: it was that the click was wrong in **both**
  directions. No `role`, no tab stop, no Enter/Space — and every click inside
  the card bubbled into the `<section>`, so pressing one of the panel's *own*
  `actions` fired the card's handler too. A card that opens something and also
  holds a Delete button was doing both.
- The kit already had every piece, and looking for them first is what made
  this small: `getSurfaceTriggerTokens(tone)` ships the hover wash and a
  complete **inset** focus ring (inset because an outer ring is clipped by any
  `overflow: hidden` ancestor — "which every `Panel` has"), and
  `CollapsiblePanel` carries the reason a card is a `div`/`section` with
  `role="button"` and never a native `<button>`: the actions render buttons,
  and a button inside a button is invalid.
- Keyboard activation goes through `sectionRef.current.click()`, not a direct
  call to `onClick`. A native button turns Enter and Space into a *click*;
  doing the same keeps pointer and keyboard on one guarded path and hands
  callers the `MouseEvent` their `onClick` is typed for. Two handlers that can
  drift beat one that cannot.
- **Ignore a click when the pointer was dragged — not when text is selected.**
  The first cut asked `window.getSelection()?.isCollapsed`. Headless Chrome
  showed the cost: after the user drag-selected any copy, the selection stayed
  live and Enter on the focused card then did *nothing* — a stale selection
  anywhere on the page had quietly disabled the card's keyboard. Record the
  press point on `mouseDown`, compare on `mouseUp` (≈4px slop), and the drag is
  attributed to the card actually dragged; keyboard activation has no preceding
  press, so it is untouched.
- `role="button"` around arbitrary content is a real defect, not a style
  choice: a card named after all of its text swallows the controls inside it.
  The demo proved it without trying to — a card holding a button labelled
  "Delete" is announced as *two* buttons both named "Delete", and the jsdom
  test had to drop to `querySelector` because `getByRole` could not tell them
  apart. Warn once, name both ways out (`clickable={false}`, or a real
  `Button`/`Link`), and scope the check to the body so the component's own
  chrome never triggers it.
- Rule: a container that becomes a control must answer three questions — what
  is it to a screen reader, can the keyboard activate it, and whose click was
  that. Answering only the third (or only the first) is how both bugs above
  shipped. Verify with real input: `Input.dispatchMouseEvent` needs
  `buttons: 1` on the press and `text` on key events, and the target must be
  inside the viewport, or the click lands on nothing and the probe still looks
  green.

## A glass field that ignores its tone is just an elevated box

- `variant="glass"` accepted `tone` on nine React fields and four Vue ones and
  then threw it away: `getInputVariantTokens` reads its `tone` argument in the
  `ghost` branch **only**, so every other variant took its `surface` verbatim
  from the token table, where glass is hard-coded `bg-white/45 dark:bg-white/10`
  — white, no hue, in both schemes. Measured in the browser the computed fill
  was `oklab(1 0 0 / 0.1)`, which is why a "glass" field reads as `elevated`
  dropped onto a photo. The fix belongs in the token, not in whichever component
  was open at the time: the same branch repairs all thirteen call sites at once.
- A **resolved** value is not a **chosen** one. Every field does
  `tone ?? color ?? "blue"`, so tinting glass from the resolved tone would
  silently repaint every bare `<Input variant="glass">` in the product. The
  distinction has to be carried from the call site (`explicitTone`) because a
  function handed `"blue"` cannot reconstruct it.
- And a **destructuring default destroys that distinction outright**: four of
  the fourteen sites defaulted `tone = "blue"` (or `color = "blue"`) in the
  parameter list, where the local is indistinguishable from a caller's choice.
  The default has to move out of the parameter into the body
  (`const tone = toneProp ?? "blue"`) so `explicitTone` can still be undefined.
  Vue's `withDefaults` is the same trap wearing a different hat. The suite found
  this, not the review — `SearchBar` came out blue with no tone passed.
- Strip, then paint — never `surface.replace("bg-white/45", …)`. A literal
  replace goes silently stale the day someone edits the token table: it finds
  nothing, the old fill survives underneath, and the field is untinted again
  with nothing said about it. Follow `stripBorderColor`/`stripTextColor` and
  anchor the regex, because a naive `bg-` match also eats `bg-gradient-to-r`,
  `bg-cover` and `bg-center`. Two strippers over one string is its own hazard —
  `stripBorderColor` edits the same `surface` when a validation status is set.
- Choose a *look* on rendered pixels, not on class strings. Five candidate fills
  were cloned onto the live field and screenshotted over the demo photo **and**
  over a plain background: the photo made a sheer fill look decisive, and a
  `bg-{tone}-100/45` that reads clearly over a photo is a whisper over a plain
  app surface. Button's control-glass fill (`bg-{tone}-200/65`) was rejected for
  a field — its own docstring says that opacity is tuned for a small target
  that has to stay legible against its own label; a field spans a row.
- Safelist checks must fail loudly. Verifying all 21 tones against
  `dist/index.css` first reported "no missing tones" for **zero** colours,
  because the palette extraction had silently produced an empty list. Assert the
  count you expect, and assert the browser's computed style too — a class can be
  written correctly in source and simply not exist in the stylesheet.
- A test that compares a component to a function the component does not call
  passes vacuously. Three Vue matrix tests did `getInputVariantTokens(variant)`
  — no tone — and compared it to a component that also ignored the tone: green
  while both sides were wrong. The first honest assertion this area had was
  written today, in a `SmartInput.test.ts` that did not exist before.
- `Page.captureScreenshot` wants **document** coordinates with
  `captureBeyondViewport` and **viewport** coordinates without it. Handing it
  `getBoundingClientRect()` output with the flag set produces a pristine white
  PNG that looks exactly like a passing screenshot; `scale` belongs inside
  `clip`, and leaving it out yields no data at all.

## A collaboration channel carries intent, never data

- `TaskBoard`'s `transport` publishes only presence, `grab`, `hover` and
  `release`. Card data never rides it: after a drop the app commits through its
  own backend and every client gets the new `cards` prop. Mixing the two makes
  the board a sync engine with conflict rules it cannot know; keeping them
  apart lets any pub/sub room plug in with a few lines. The docs' live example
  needs a *second* BroadcastChannel standing in for the backend — without it
  the other tab sees the drag but never sees the drop land.
- Lock arbitration has to be a pure reducer every client runs over the same
  events: the earliest `grab` wins (`at`, ties by `userId`), so two people
  grabbing at once agree on the winner without a server. The loser's drag is
  cancelled by an effect that watches holds against the active drag — pointer
  and keyboard alike, because both run through the same drag state.
- Expire holds on the **local** receive clock (`seen`), not on the peer's `at`
  — peer clocks drift. And apply your own heartbeat locally too, or your own
  hold expires under a pointer that is simply holding still.
- Answer a newcomer's `presence` immediately (once per unknown peer). With
  heartbeat-only presence a fresh tab showed "1 online" for up to five seconds.
  Closing a tab mid-drag frees its card at once through `pagehide → leave`; the
  8 s TTL is only the fallback for a laptop lid.
- Remote ghosts render in a portaled, fixed overlay measured against the
  buckets, never inside them — a peer's drag must not move a pixel of your own
  layout or your own drop target.
- jsdom cannot show it, a real browser does: a pointer drag sweeps a text
  selection across every card it crosses. Set `body.style.userSelect = "none"`
  for the life of the drag (restore the previous value) and clear the selection
  on lift. Found by driving headless Chrome over CDP with
  `Input.dispatchMouseEvent`, not by the unit suite.
- TaskBoard is React-only for now: **Vue is a step behind.** The engine lives in
  `common/taskboard` so the Vue port renders against the same logic.

## ScrollArea content is a table — full-height children need `flex!`

- `ScrollArea` wraps its children in a `display: table` box (`table min-w-full`)
  so wide content can widen it. A child that must fill the area's height — a
  kanban row whose columns stretch to the tallest — gets no definite height
  through an anonymous table cell, so `h-full` / stretch quietly do nothing.
  Pass `contentClassName="flex! h-full"`: the Tailwind v4 important suffix beats
  `table` regardless of stylesheet order, and the row inside then stretches
  (default `align-items: stretch`) without any percentage height.
- Drag auto-scroll that looks for its scrollers by attribute has to resolve a
  ScrollArea frame to its `[data-slot="scrollarea-viewport"]` — the frame is
  `overflow: hidden` and never scrolls.
- Collapse animations that unmount content: keep the region mounted and
  `inert` for the transition (`usePresence`), then unmount. `inert` keeps focus,
  arrow-key navigation and drop targets out of a region that is still visible
  while it closes. Mount the other state's layer only during the transition
  too, or the steady state carries a hidden duplicate of every label.

## Derive a dark theme from a fit, not from a guess

- `GradientBackdrop` derives a missing light or dark side. The formula is a
  least-squares fit of OKLCH lightness over the 24 hand-picked light/dark pairs
  of the six templates — not an inverted-lightness rule of thumb. A single
  global line (`L_dark = 1.04 − 0.84·L_light`) missed the glow colours by 0.11:
  the six glows share one light value but use different darks. Fitting **per
  colour role** (glow / from / via / to) halved the worst error (0.079).
- Fit each direction separately. Inverting the near-flat `from` line
  (`L_dark = 0.33 − 0.14·L_light`) multiplies every difference by ~7, so a
  mid-tone dark colour would come back pure black. The regression of light on
  dark is its own line.
- Keep the hue, scale chroma (×2 going dark, median of the pairs) and cap it —
  near-grey pairs make the chroma ratio swing from 0.6 to 3.1, so the ratio is
  only a guide. Out-of-gamut results keep L and H and give up chroma (binary
  search), the CSS Color 4 way.
- Lock the templates with golden strings: the generator must reproduce every
  original hand-written CSS string byte for byte before anything consumes it.

## PageBodyLayout / docked SidePanel (2026-10-25)

- A layout must not own behaviour its children already have. Giving the
  layout collapse state, toggles and resize handles duplicated what the rail
  and SidePanel do themselves (two expand icons, a toggle outside the panel).
  Rule: the layout is zones sized by content; collapsible/resizable controls
  animate and resize themselves in flow and the centre follows.
- A flex column with `min-w-0` lets its child's inline `minWidth` overflow
  into the neighbouring zone instead of scrolling. Put the minimum on the
  flex item itself and floor the row at `min-width: fit-content`.
- The react demo imports the built `react/dist/index.css`, not the kit
  sources. A utility class new to the kit renders as nothing until
  `npm run build` in `react/`, while classes that already existed keep
  working — so the failure looks geometric (0px-wide line, square corners, a
  grip fallen to the top of its box), not like missing styles. Rebuild before
  judging the demo, and measure with getComputedStyle when it looks half-styled.
- A resize line on a rounded panel must inset by the corner radius on the
  edge it runs along, or it runs past the curve. Map it from the same corner
  scale (`BAR_INSET` beside `INNER_CORNER`), never a fixed inset.
| 2026-11-18 | CSS / Test | **The contract guard scans comments too — grep the new prefix across `react/src` before adding it to `CONTRACT_PREFIXES`.** Adding `pill-` to guard `.pill-pulse` (a raw hook whose colour rides as an inline `--pill-glow`/`--pill-glow-dark` custom property of `var(--color-{tone}-{shade})` — the Select-accent precedent, so no safelist shape and no hand-written colour map) failed on a phantom emitted class: the tokeniser matched the phrase "pill-scale corner" inside an unrelated InputOtp comment. Rephrase the comment, don't weaken the guard. Second, from the same feature: a running keyframe animation beats the plain declaration that paints the `focus-visible` ring — any keyframe animating `box-shadow` must re-composite the `--tw-*-shadow` variables ahead of its own layer, or the pulse eats the focus ring on a clickable pill. | Pill |

## Sub tasks on TaskBoard cards — presentational dots inside a control (2026-11-18)

- Progress rendered **inside** a `role="button"` card must not be interactive:
  `DotStepper` dots are buttons, so the stepper grew a `readOnly` mode — dots
  as `role="img"` spans with their tooltips, `tabIndex={-1}` stacks, clicks
  left to the card. Reusing `disabled` for this was the wrong tool: it fades
  the row `opacity-50` (pending dots sink to ~10%) and announces a disabled
  control where none exists.
- Chrome-probe test assertions break when card content adds semantic tags:
  `container.querySelector("section")` for "plain renders no Panel chrome"
  started matching the DotStepper group inside a card. Scope such probes
  (`:scope > section`) — they guard the wrapper, not the content. Same trap
  one notch smaller: `within(card).getByText("1/3")` broke when a sub task
  `done/total` fraction printed the same string as the checklist glyph —
  sample data with two count-ish badges per card must keep their texts
  distinct.
- The sub task model resolves in the engine, not the renderer: `resolveSubtasks`
  in `common/taskboard` maps `done`/`status` to one of four stepper statuses
  (first unstated item = active), and the strings are deliberately identical
  to react's `StepStatus`, so the card just hands the list to `DotStepper`.
  `applyMove` already spreads cards, so new per-card fields ride through
  moves/undo/collab with zero engine work.
- Panel drops `aria-*` props it does not model (DotStepper's `aria-disabled`
  has never reached its section element — it only paints `opacity-50`): assert
  what Panel actually forwards before testing a caller's aria story.

## SideMenu `searchScope` — one question, two consumers (2026-11-18)

- The menu search filters in two places, and only one of them is the filter: the
  `visibleItems` memo decides which top-level rows survive, and `renderLinkRow`
  independently re-filters `visibleChildren` so a matched parent shows only the
  branches that matched. A scope prop that touched only the memo would leave
  depth-0 matches rendering empty. One derived boolean (`searchTopOnly`) read by
  both is what keeps them telling the same story.
- Depth-0-only matching makes the no-results row reachable by a query that does
  match *something*, one level down. That is the point of the mode, and it came
  for free only because `hasVisibleLink` is derived from `visibleItems` — a
  second source of truth about "did anything match" would have shown an empty
  list with no explanation.
- `ExampleCard`'s `description` is typed `string`, unlike a props-table row's,
  which takes JSX — so the `<C>` code-span component the prose elsewhere uses
  cannot appear there. Quote a literal (`searchScope='top'`) instead of
  reaching for markup that would render as text.

## AvatarGroup chip popovers — hover timing is the caller's business (2026-11-18)

- `Popover`'s hover mode opens on `mouseenter`, which is right for one trigger
  and wrong for a **row of touching triggers**: a condensed strip packs eight
  chips into ~200 px, so crossing it flashed a panel per chip — worse than the
  native `title` it replaced. The fix is a 400 ms dwell, and it lives in the
  chip, not in `Popover`: the component that knows its own density owns the
  open intent (`visible` + `onOpenChange`, `triggerMode="hover"` kept for the
  150 ms cross-the-gap grace that lets the pointer travel into the panel).
  Adding `delay` to the shared component would have been the tempting shape and
  the wrong one — one component's rhythm is not every caller's.
- A panel anchored inside a *moving* strip must be dismissed, not tracked.
  `Popover` observes its trigger wrapper with a `ResizeObserver`, so an open
  panel during the 20 ms/item cascade re-measures every animation frame — the
  layout-animation-is-a-measurement-driver lesson, one notch smaller. Closing
  on `expanded` is both cheaper and more honest: a panel has nothing to point
  at while its chip slides away.
- `Popover` clones its trigger with `onClick`/`aria-haspopup`/`aria-expanded`,
  but `handleTriggerClick` calls the trigger's own handler first, so wrapping
  an element that already reports a click is safe — assert it anyway (one
  test), because the override is one refactor away.
- Checked in `axe-core/axe.js` rather than assumed: role `img` lists
  `aria-expanded` in `attributes.allowed`, and `ariaAttributes['aria-haspopup'].global`
  is `true` — so a Popover trigger on a `role="img"` chip does not trip
  `aria-allowed-attr`. Read the library's own standards table before dropping a
  role you think is in the way.
- jsdom never fires `animationend`, so a Popover's overlay stays in the DOM
  after a close: assert a close on the trigger's `aria-expanded`, which flips
  immediately, not on the node's absence.

## A ghost field has to survive a white page (2026-11-21)

- `ghost` rested on `bg-{tone}-50`, which is a *different colour* per tone
  family. Measured as ΔE76 from white across the 21 TrueColors, a chromatic
  `-50` sits 5.0–12.1 from the page while an achromatic one sits 1.4–3.0 —
  `neutral-50` and the page are the same paint. So "the grey inputs are too
  light" was never a grey problem; it was one token answering for two families.
  The fix is `ghostFillShades(tone)` in `Theme.ts`: chromatic rests at `-100`,
  the five achromatic tones at `-200`, hover one rung up, rim one rung above
  that. One formula and a named list (`ACHROMATIC_TONES`), no per-tone table to
  drift. Same shape as the Panel `tonalBg` fix — the answer was in the ladder,
  not in a special case.
- Keep the *rest* border transparent and put the rim on hover. Giving the rest
  state a border would have made `ghost` and `flat` the same box; the hover
  border is what says "this is a field you can type in" without redrawing it.
  Hover stays a colour response, never geometry — same rule as everywhere else.
- `inputVariantTokens.ghost` is a decoy: every call goes through
  `getInputVariantTokens`, which overwrites `surface`, so the literal in the
  table is dead text that still reads as the spec. It has to be edited in the
  same commit as the helper or the next reader audits the wrong thing.
- Several field tests were green for a false reason.
  `expect(cls).toContain("bg-violet-50")` is satisfied by `dark:bg-violet-500/10`
  sitting in the same class list — the assertion passed while the light fill
  changed underneath it. Split the class list, or anchor at word boundaries
  (`/(^|\s)bg-violet-100(\s|$)/`). The substring traps are the reason only two
  tests failed for the right reason when the ladder moved.
- Baseline before blaming the diff: eight React suites and four Vue Button
  assertions were already red on a clean tree. `git stash push <my files>` →
  rerun the same files → `git stash pop` costs a minute and keeps an unrelated
  failure from being adopted.

## A tri-state prop that Vue quietly made boolean (2026-11-22)

- `collapsible?: boolean` on `InfoRow.vue` meant three things — *undefined: derive
  from the `#body` slot; true/false: force it* — and Vue's prop casting collapsed
  the first into the second: an absent `Boolean` prop arrives as `false`, so
  `props.collapsible ?? hasBody` read `false ?? hasBody` and the body never opened
  a disclosure. Nine red tests later the fix is one line in `withDefaults` —
  `collapsible: undefined` — which keeps the absent-ness the `??` was written for.
  `CollapsiblePanel.vue` had already learned this (`expanded: undefined`); the
  trap only bites anyone writing the *next* tri-state prop, so it deserves a
  second telling: any prop whose `undefined` carries meaning gets an explicit
  `undefined` default, no exceptions.
- `last:border-0` outranks the plain `border-b` class it is meant to lift —
  a pseudo-class is specificity, and Tailwind's ordering doesn't save you. So an
  opt-in `bottomBorder` edge cannot stack next to the hairline: the row computes
  one edge or the other (`sectionEdge` suppresses the hairline), and the caller's
  rule deliberately carries **no** `last:` clause — the last row of a key/value
  table is exactly where the caller asked hardest for the edge. A `last:` there
  would have quietly un-drawn the feature at its most visible spot.
- In Vue tests, `wrapper.findAll("div")[0]` on a *plain* row is the row root
  itself, not the new main-line child — a click "on the toggle" landed on the
  root and re-emerged as a stray fallthrough emit. Resolve the node first
  (`rowRoot(w).children[0]`), then `new DOMWrapper(node)` and trigger on that;
  index-into-`findAll` asserts the tree, not the interaction.
- Yesterday's baseline habit paid for itself again: the eight React suites and
  four Vue Button assertions were still red on the shared tree before any of
  this work — confirmed against `git log` (other commits, other components)
  rather than adopted from the diff.

## MenuButton — composing Button and Menu, and proving the tree was already red (2026-11-22)

- Widening a prop that *shadows* a base vocabulary prop needs the shadow removed
  first: `title` collides with the HTML `title?: string` inside `ButtonProps`, and
  Pill already ships `label?: string` — both had to enter the `Omit` list before
  `MenuButtonProps.title: ReactNode` / `MenuButtonPillConfig.label: ReactNode`
  could typecheck. And spreading the pill config onto `<Pill {...pill}>` leaks the
  widened `label` back into Pill's own `label` slot; destructure it and pass it as
  children instead.
- The popup height cap rides a custom property: `MenuPopup` writes
  `--menu-popup-max-height: innerHeight - top - 8` on the fixed portal and the
  `MenuSurface` scroll div folds it into `min(…, var(--menu-popup-max-height, 100dvh))`.
  jsdom makes that cheap to assert — zero rects pin `pos.top` to 4, so the property
  is exactly `innerHeight - 12`, and the portal is just the body child whose style
  says `position: fixed`. `Array.prototype.at` is not in the kit's lib target;
  `branch[branch.length - 1]` it is.
- Inline submenus are collapsed until their parent row is clicked, so a selection
  deep in the tree must be *walked to* in tests: assert the parent's value echo,
  click the parent, then query the `menuitemradio`. Querying the leaf directly
  tests a closed branch and "fails" correctly but confusingly.
- Docs shared primitives have exact prop names worth grepping before first use —
  `PropsTable` takes `props` (not `rows`), `EventLogControl` takes `log` (not
  `events`), and `ControlAccordion`'s `defaultOpen` lives per-group, not top-level.
  `SurfaceCorner` has no `rounded-4xl`; the playground's option lists are the
  ground truth for state unions.
- The baseline habit again, upgraded: 18 failures on the shared tree were not
  merely checked against `git log` — a `git worktree` at HEAD with symlinked
  `node_modules` reproduced 7 of them on a pristine checkout, and the rest
  (traceGraph i18n keys, StatTileDrilldown timeouts) belong to a parallel WIP that
  also has uncommitted edits to `styles.css`/`Popover.tsx`/`StatCard.tsx` sitting
  in the same tree. With two features in flight, a green full-suite run is not the
  gate; *my files green + baseline-identical failures* is.

## The menu's scroll became the kit's ScrollArea (2026-11-22)

- The collision cap now rides the `ScrollArea` **frame** as an *inline* style
  (`min(…, var(--menu-popup-max-height, 100dvh))`) and the built-in
  `max-h-[inherit]` viewport scrolls inside it. Inline, not a class — the
  viewport's own `overflow-auto` competes with class-set clamps in the cascade,
  and a lost contest leaves an axis that scrolls with no bar.
- A menu must not gain a tabbable scroll viewport: `ScrollArea` defaults
  `tabIndex: 0` while overflowing, which would insert a stray tab stop into a
  roving-focus menu whose focused rows already scroll into view natively.
  `tabIndex={-1}` keeps the keyboard the menu's own.
- `horizontal={false}` on lists: a `role="scrollbar"` that scrolls nothing is
  a promise the region cannot keep. And for tests, `ScrollArea`'s `data-slot`
  attributes are the stable hooks — structural CSS queries like
  `[data-menu-padding] > div` quietly re-point at whatever renders first.

## A playground control that does nothing is often a frozen module graph (2026-11-23)

- `Panel` grew `activeTone`/`pulseTone` and `MultiSelectPanel` grew
  `checkboxTone`, and the report came back "the pulse colour doesn't change —
  in the playground". It wasn't the prop: the docs app aliases
  `@cjlapao/ui-kit` → `react/src/index.ts`, and a `vite dev` server started
  *before* the edit keeps the transformed module graph it already resolved. The
  **new docs file** HMRs in (the swatch row renders, so the control looks
  alive) while the **old `Panel` module** answers it and drops the unknown
  prop. The tell was that the same tab also couldn't resolve a component added
  to `components/index.ts` after the server started. Restart before debugging
  the prop — the user's own restart closed it.
- The cheap discriminator, before reading any source: read the handoff off the
  live page.
  `getComputedStyle(document.querySelector('.panel-pulse')).getPropertyValue('--panel-glow')`
  answers `var(--color-blue-500)` when the tab runs the pre-prop component and
  `var(--color-rose-500)` when it does not — which of three hue props is at
  fault stops being a guess.
- Verified rather than assumed, because the feature rides on it: a custom
  property consumed **inside `@keyframes`** (`.panel-pulse` →
  `--_panel-glow: var(--panel-glow, currentColor)` → `color-mix` in the
  keyframe's `box-shadow`) *is* re-resolved per frame by Chromium when the
  property changes mid-animation. A colour-agnostic keyframe driven by a var
  needs no animation restart when the caller changes the hue — no hue-keyed
  `animation-name`, no remount `key`. Measure the animated state separately
  from the `prefers-reduced-motion` static rule: measuring only the static rule
  would have left that claim untested.
- Playwright note for these throwaway harnesses: only `playwright-core` is
  installed and it is CJS — import it by absolute path as a default export
  (`const { chromium } = pw`). `NODE_PATH` does not apply to ESM resolution,
  and a named import throws.

## Toggle rows in a menu — a switch that is not a switch (2026-11-22)

- A menu row is one `<button>`, so the kit `Toggle` cannot live inside it: an
  `<input>` inside a button is illegal HTML and the activation would double-fire.
  `type: "toggle"` therefore draws a *presentational* span switch — `aria-hidden`,
  no input, no second control — and the row's own `menuitemcheckbox` +
  `aria-checked` carries the state. Same contract as the TaskBoard subtask dots:
  controls don't live inside controls, they get mirrored.
- The theme's toggle track tokens are input-bound (`peer-checked:bg-…`), useless
  to a no-input span. Peel the `peer-checked:`/`dark:peer-checked:` prefixes and
  paint the remainder from the `checked` prop — consistency without duplicating
  the palette. Off-state is variant-invariant neutral (`bg-neutral-200
  dark:bg-neutral-600`), on-state is the solid token, thumb travel mirrors the
  size table's right-wall flush rule.
- Widening `checkable` to include `toggle` was not enough: the leading glyph
  slot keyed off `checkable`, so toggles lost their icon. The slot gates on
  `checkbox | radio` specifically; the switch draws *last* — after `trailing`
  and the value echo — so a row can carry text and a switch at once.

## Menu defaults — tiered flyouts and an earn-your-gutter icon slot (2026-11-22)

- Submenus are `tiered` by default: cascading popups are what menus actually
  want (no unbounded vertical growth, no focus maze through inline sections),
  so the boring default is the good one. `inline` remains for consumers that
  want in-place disclosure — the tests that exercise its semantics now pin
  `submenuMode="inline"` explicitly, because a default flip must not silently
  re-target a test.
- The leading glyph gutter is *earned*: a list reserves the 20px slot only when
  some row in that list paints one — an `icon`, or a checkbox/radio check that
  lands in the same slot. Per-list (each nested MenuList decides for itself),
  all-or-nothing for alignment: one icon row keeps the gutter for the whole
  list; a text-only list starts flush at the menu padding.
- An eslint-disable-next-line guards the `<ul>` handlers by *next line* —
  inserting a const between directive and JSX silently un-guards it and turns
  the directive into an "unused directive" warning. Directives stay adjacent
  to their target, always below other insertions.

## closeOnSelect — a layered default was the missing half (2026-11-22)

- The per-item stay-open flag existed but was invisible: no tests, no PropsTable
  row, no playground control — so it read as "missing feature". An option no
  one can discover is a feature that doesn't ship; docs surfaces are part of
  the API.
- Closing is now three layers, nearest wins: `item.closeOnSelect ??
  props.closeOnSelect ?? !checkable`. A menu-wide false turns the whole menu
  into a multi-pick/live-preview panel; a single row can still opt back in.
  Each layer boundary got its own test — precedence bugs hide exactly where
  two `??`s meet.

## Submenu clicks end the branch, not the menu (2026-11-22)

- Selecting a plain row inside a submenu no longer nukes the whole popup: the
  chain collapses back to the root list and focus returns to the row that
  opened it. Only clicks at the root close the menu — unless the author said
  so: an explicit `closeOnSelect: true` (item or menu-wide) closes everything
  at any depth. The layering thus gained a fourth question — *what* closes —
  answered by `depth` and by explicit-vs-implicit: implicit defaults are
  depth-aware, author intent is obeyed literally.
- Focus restore after branch collapse goes through `data-menu-id` (now on
  every row) rather than `getElementById` — item ids are consumer strings, so
  they must be matched by dataset walk, never interpolated into a selector.
- Inline sections collapse by toggling each ancestor in `findSelectedBranch`
  that is expanded — same contract as tiered `setPath([])`, which keeps the
  two submenu modes honest with each other.

## MenuSwitch thumb frozen — the stale-CSS trap bites again (2026-11-23)

- Symptom: the row-level toggle's switch changed track color but the thumb never
  travelled. The markup was byte-for-byte the real Toggle's recipe; the class
  simply was not in the *served* CSS. `translate-x-3` is a bare utility the kit
  uses nowhere else (the real Toggle drives the same travel through
  `peer-checked:translate-x-3`), so when the demo's statically imported
  `react/dist/index.css` predates the component, only MenuSwitch-unique classes
  go missing — everything else looks styled and the bug reads as a component
  defect. Rebuild after *any* new kit literal
  (`cd react && ./node_modules/.bin/tailwindcss -i ./src/styles.css -o
  ./dist/index.css`) and `grep "\.translate-x-3 {"` before believing a control
  is broken. jsdom can't catch this: the class is on the node either way, so
  pair the class-composition test with the CSS rebuild ritual.

## Menu-wide closeOnSelect=false protects the root, not submenus (2026-11-23)

- "Never close" meant the whole popup freezes, but a submenu is its own
  interaction: selecting a plain row in an open submenu must still end that
  branch (collapse to root, focus back on the opening row) even when the menu
  opted out of closing. The activate check split from one `explicit ?? !checkable`
  gate into three: explicit true closes everything; row-level false pins the
  row and its submenu (the effort-row flow); implicit + plain + depth>0 always
  collapses — regardless of the menu-wide flag, which now only governs the root
  list. A global opt-out should never be able to freeze a nested surface that
  has its own collapse contract.

## Open menu owns the space — the trigger's tooltip steps aside (2026-11-23)

- A portalled tooltip (z 9999) stayed frozen over the just-opened Menu's rows:
  the cursor rested on the trigger the whole time, so neither mouseleave nor
  blur ever fired. Suppression is a surface-ownership rule, not a hover event:
  `TooltipWrapper.disabled` (hides a visible tip, cancels the pending reveal,
  and blocks new ones while set) threaded through `Button.tooltipDisabled` and
  the standalone `Tooltip`. MenuButton mirrors the menu's open state (`open ??
  internalOpen`, updated in the `onOpenChange` wrapper) — it must work for the
  uncontrolled menu too, and closing hands the tooltip back to normal hover.

## A field's fill is one of six decisions `tone` makes — splitting it belongs in the theme (2026-11-24)

- `tone` on a field drives focus border, focus ring, icons, the inline button's
  ring, the gradient's glow **and** the resting fill. A caller who wanted a
  tinted field with brand-neutral states had no way to ask for it — the only
  lever moved all six. `InputVariantOptions.backgroundColor` takes the fill off
  that list, in `getInputVariantTokens` (the single owner of field surface
  tokens), so the ten field controls get it by forwarding one option and no
  component can be fixed by a local patch that leaves the others wrong. The
  states keep coming from `getFieldToneTokens`/`resolveGlowGradient`, which is
  what makes the decoupling structural rather than a naming promise.
- **Per-variant recipe, not one tone step.** `flat`/`elevated` take `-50`,
  `glass` `-100/45` (sheer, over its own blur), `gradient` `-50/80` (sheer, so
  the glow behind the field still reads), dark rides `-500/10` and `-500/15`;
  `ghost` re-hues the washes of its own `ghostFillShades` ladder rather than being
  painted.
  `underline` has no box, so there the option is a documented no-op, and
  `neutral` means "the variant's own resting fill" (the Panel precedent) rather
  than a hue. A flat `bg-{hue}-100` for all six would have erased the difference
  between `flat` and `glass`.
- **Ordering, not just content:** the override is applied *after* the `glass`
  `explicitTone` branch, because that branch writes the whole fill itself.
  Applied before it, the tone silently wins on exactly the variant that most
  wants the option, and the bug reads as "the prop does nothing on glass". Same
  family as the two-strippers-over-one-string trap: `stripFillClass` runs first
  so the old fill cannot survive underneath the new one.
- **A `hover:` class is still an affordance, not paint.** In `ghost` the washes —
  rest, hover step, both dark steps — follow `backgroundColor`; the hover rim stays
  in `tone`. The first cut moved the rim with the fill on the ladder-legibility
  argument (the rim sits one rung under the hover step, so the box reads as
  deepening *and* gaining an edge). That argument only holds while both sides read
  the same hue: under an override it produced a rose field answering the pointer in
  rose, which is precisely what the caller had not asked for, and it contradicted
  this option's own docstring ("only the `bg-*` colour utilities are replaced")
  from the day it was written. The ladder survives the split because
  `ghostFillShades` is called twice — `rest`/`hover` from the background hue, `rim`
  from the tone — so the rim keeps its rung whatever the wash wears. Worth keeping
  as the general rule: *a state class earns its hue from whatever the state answers
  to, and a pointer or keyboard state answers to the tone.*
- The regression bar is code, not intention: with the option absent the getter
  is byte-identical for all six variants; with it present, every non-fill token
  (border width/sides, blur, shadow, radius, the hover rim) plus
  `text`/`icon`/`translucent` are untouched. `fieldFillFor` returning only `bg-*`
  *colour* utilities is what makes that invariant structural — and the comparison
  exempts nothing but `bg-*`, which is exactly how the rim regression was
  catchable in the first place.
- **Forwarding wrappers: grep the render sites, don't trust the shared object.**
  `DynamicFormField`'s `Map` branch renders `<KeyValueArrayField>` with an
  explicit prop list instead of spreading `shared`, so a hue added to `shared`
  alone tinted three of four branches and quietly skipped the key/value rows — a
  partial feature that no test fails. Every explicit prop list in a wrapper is a
  gap of that shape. Conversely `PasswordInput`/`SlugInput` inherit through
  `{...rest}` and now *test* it, including that the prop never lands on the
  `<input>` as an unknown DOM attribute.

## The safelist guard is only green against a rebuilt stylesheet (2026-11-24)

- `themeSafelist.test.ts` asserts generated classes against `dist/index.css`, so
  it passes just as happily on a build from *before* the change: a green run is
  no evidence that a class the theme has only just started emitting is in the
  bundle. Rebuild (`cd react && npm run build`, or the tailwind one-liner in the
  MenuSwitch row above) before trusting it. The trap is symmetric — a stale
  stylesheet also hides a class that *was* removed.
- What that caught here: the field override's first pass added
  `@source inline("bg-{COLOR}-50/80")` on the theory it was a new shape. It was
  already declared twice above, once for `InputGroup`'s box, and the stale `dist`
  had the class in it, so the test never contradicted the wrong theory. The
  right entry was a comment recording that **no shape is new** — the reflex is to
  "add the missing shape" and duplicate one, and duplicated `@source inline`
  lines make the file's real coverage impossible to read.
- What is genuinely new is a *producer*, not a shape: `themeSafelist.test.ts`
  now walks `getInputVariantTokens` across six variants × 21 hues with the
  override set. A fifth recipe added in `Theme.ts` later has to show up in the
  generator or the build says so — which is the failure mode this file has
  accumulated rows about for months.

## A prop's name is the component's vocabulary — `fillTone` where the control *is* the field, `inputFillTone` where it *has* one (2026-11-25)

- The override landed as `backgroundColor` and lasted one day. The word was
  already the **card's**: `Panel`, `StatCard` and `MultiSelectPanel` take
  `backgroundColor` for the surface they paint. `VariablePicker` is a card
  holding a search field, so in its own prop list the word could not mean
  "paint the field, not the card" — the bug report wrote itself. Now the rule is
  one line and it is a role test, not a look test: `fillTone` where the control
  *is* the field, `inputFillTone` where it *has* one, mirroring
  `inputVariant`/`inputClassName` those composites already carry. The theme
  keeps a single option, `fillTone`, because `getInputVariantTokens` only ever
  paints a field; composites map theirs into that bag. One option in the theme,
  two public names is not duplication — the two names are the only place the
  card/field distinction is written down.
- **The names that lost, and what each would have cost:** `fillColor` is already
  the chart family's (`react/src/components/chart/props.ts`); `fieldTone` reads
  as a second `tone` on a component that has one; `fieldColor` worse, because
  `color` is a literal *alias* of `tone` on six of these components, so it would
  have joined a family of aliases meaning the opposite of what it says;
  `backgroundTone` still reads as "the card's tone"; `surfaceTone`/`surfaceColor`
  collide with the existing `SurfaceTone` type. What survived says what it
  paints (fill) and what it accepts (a `TrueColor`), and nothing else. Naming is
  cheapest before the first commit and gets more expensive every day after — the
  whole cost here was a day of grep.
- **A JSX site takes the *target's* word, not the caller's.** The mechanical
  rename produced `fillTone={inputFillTone}` on a `<KeyValueArrayField>` at
  `DynamicFormField.tsx:331` and the same at `KeyValueArrayField.tsx:474` for its
  internal `Rows` — `TS2322: Property 'fillTone' does not exist`. Composite→composite
  forwards keep `inputFillTone`; composite→`<Input>`/`<SearchBar>` forwards use
  `fillTone`. Worth noting *how* this was caught: the props are typed interfaces,
  not `Record<string, unknown>` bags, so the compiler read the catalogue for me.
- **The contract suite is the durable half, and it found three things on its own
  first run** (`react/src/components/fieldFamilyFillContract.test.tsx`, sixteen
  rows, hue and tone deliberately disagreeing). Popups portal into
  `document.body`, so a container-scoped leak scan silently checks nothing —
  every popup assertion had to move to the body. Four of the five `open()`
  helpers were no-ops (wrong trigger, or a controlled value discarding the typed
  text), and only became visible once each row asserted the reveal had *added
  nodes* — a contract whose setup quietly does nothing is worse than no
  contract, because it reads like coverage. And `InputGroup`'s focus affordance
  is an `outline`, not a border, so "the tone still owns the affordance" has to
  accept `border|ring|outline` or it fails a component that was always correct.
- **Prove it can fail.** Adding ` border-${options.fillTone}-400}` to the fill
  assembly in `Theme.ts` reddened all sixteen rows; deleting it returned them to
  green. Nobody should trust a cross-component contract they have never watched
  reject something.
- The hue under test is `fuchsia`, not the `rose` the design notes reach for.
  Rose is the kit's semantic error colour — `VariablePicker` paints a missing
  value `text-rose-500` — and a leak detector that flags a semantic colour gets
  weakened inside a week.

## A legacy component retires by absorbing its semantics, not by rewriting its callers — Menu takes DropdownMenu's popup vocabulary (2026-11-25)

- Deprecating `DropdownMenu` looked like a migration ("port the eight call
  sites") and was really an absorption ("say everything it says"). Menu was
  already the richer widget — submenus, checks, typeahead, Panel surfaces —
  but four observable behaviours kept the old component irreplaceable:
  `align: "end"`, `width: "trigger"`, the split-button caret as the alignment
  reference, and the SideMenu popup tier. A replacement that cannot *say* what
  the legacy thing says gets forked, not adopted.
- **Alignment belongs in the pure geometry, not the component.** `start`/`end`
  joined `center`/`grow` in `common/tooltip/placement.ts` as one more edge
  mode of `alignAlong`, so the parity is testable as arithmetic
  (`tooltipPlacement.test.ts`) and both kits inherit it for free. The
  component-side test (`Menu.test.tsx`) then only proves the plumbing — mock
  `getBoundingClientRect` (the portal is the element containing
  `[role="menu"]`, the trigger is the button) and assert the pixel the math
  implies. One number per test; the interesting assertion is always
  `end ≠ grow ≠ center` at the same geometry.
- **`"end"` is not `"grow"` pretending.** Grow asks "which way has room" and
  an edge-pinned menu must not: `end` differs from `grow` exactly when the box
  fits right (grow starts at the trigger's left edge, end keeps the right
  edges flush), and `start` differs from `grow` exactly when it does not
  (grow retreats, start holds and lets the clamp move it) — the two geometries
  where an untested mode hides, so each got its own number. The z-tier came
  last: `resolveOverlayZIndex` already walked the anchor chain, but a docked
  SideMenu's aside carries no z-index, so the popup must take
  `max(chain, useMenuPopupZIndex() ?? 0)` — the same `max` the
  DropdownMenu/Picker pair learned the hard way.
- The trigger-width floor (`width: "trigger"`) moved `minWidth` from the
  portal's static style into the measured style state, because a floor that
  reads the anchor can only exist after the anchor is measured. The numeric
  path still lands as `minWidth: 256` → `"256px"`; existing floor assertions
  pass untouched — parity with the old tests is part of parity with the old
  component.
- Housekeeping that outed itself: a `TagPicker`/`Picker` highlight-wash suite
  failed on one run of an "unchanged" tree and passed on the next, which reads
  as flakiness and was not — a parallel editor was mid-refactor of those exact
  files (the `POPUP_ROW_WASH` token extraction) while the tests ran, and the
  mtimes said so. A failing run is only evidence about the tree you can still
  reproduce; check mtimes and `git diff` before believing any same-tree
  green/red pair.
- The menu's "right padding looks off" report was one measured pixel delta —
  rows sat 8px from the panel's left edge and 21px from its right — and one
  root cause: `ScrollArea` reserves the overlay bar's lane as a permanent
  `pr-2.5` inside its content, and embedding it inside an already-padded
  surface stacks a second inset that only the right edge pays. A lane belongs
  to exactly one owner; `gutter={false}` refunds it when the surface's own
  row padding (≥10px) already clears the thumb. The report never mentioned a
  number, so the first fix was measuring the screenshot instead of reading
  the JSX.

## A borderless variant that gains an edge has to move its hover rung with it (2026-11-25)

- `tonal` was the one Panel variant with a tinted fill and no edge of its own:
  `dark:ring-white/5` at rest, and a `hover:ring-{c}-300/70` ignition borrowed
  from `outlined`, which starts from nothing. Giving it a resting hairline
  meant re-deriving the hover step too — `{c}-300/70` laid over white is
  *lighter* than the solid `{c}-300` it now had to beat, so the pointer would
  have faded the very edge that had just appeared. The rule the fill already
  obeyed (`surfaceTintDepth`: `plain` / `sheer` / `tinted`) is the rule the rim
  obeys: one step past wherever the variant already sits, not one step past
  zero. And the ignition follows the property the variant actually wears —
  `surfaceRimKind.tonal` moved from `ring` to `border` in the same edit, or the
  deeper colour would have been written into a transparent ring.
- The existing hairlines each fitted one mode, which is why a third token is
  the right shape rather than a reuse: `border-{c}-300` reads 1.18:1 against a
  `tonal` fill in light but `border-{c}-500/25` only manages 1.06:1 in dark,
  and `outlined`'s `dark:border-{c}-500/50` is 1.59:1 over `tonal`'s
  `{c}-500/15` — a frame, not an edge. `tonalBorder` is therefore the light
  half of `border` plus the dark half of `outlineBorder`, and every rung is
  measured over the composite of the fill, not over the page: a rim has to
  beat its own surface (1.10:1) before it has to beat the background (1.20:1).
- Three arguments for `border` over `ring` on a Panel, not one: `ring-1` with
  no ring colour is `currentColor` (the kit has now been bitten by this
  repeatedly, and a `tonal` card's text colour is a tone's 700-shade); the
  Popover arrow is a rotated square that draws two *border* sides, so
  `getPanelEdgeChrome` has to be handed the same token the panel wears or the
  arrow reads as a heavier V than the card it points at; and `active` already
  paints a 2px inset `outline` over the resting border, so a resting border is
  the one edge that survives the pressed state unchanged.
- `common/safelist.css` is a committed *generated* file, and `npm run build`
  does not regenerate it. Adding the missing
  `@source inline("dark:hover:border-{COLOR}-400/50")` line to
  `scripts/generate-safelist.mjs` left `themeSafelist.test.ts` red until
  `node scripts/generate-safelist.mjs` was run by hand — which reads like a
  Tailwind limitation and is a stale artifact. The guard is only as good as
  `generator → safelist.css → build → dist/index.css`, in that order, every
  time. (Second lesson in the same file: check whether a shape is genuinely
  new before adding it — `hover:border-{c}-400` was already declared twice.)
- Four copies of the variant base map had to move together:
  `SURFACE_VARIANT_BASE.tonal`, React's `variantBaseStyles.tonal`, Vue's, and
  Vue TimelinePanel's — plus Vue Toolbar's private copy of the same table. A
  fifth file, Vue's `panelRimKind`, is the one that says which property *Vue*
  ignites, so tonal had to move in both tables or the hover would have lit a
  ring that no longer exists.
- jsdom computes no colours, so a class-list test cannot see an edge at all —
  it can only assert that a string is present. The rim's existence is
  arithmetic: `react/src/theme/tonalRim.test.ts` composites each palette token
  over the page and asserts ratio floors per tone, with a canary half that
  pins the *rejected* rung (the old `{c}-300/70` / `{c}-500/30`) as a failure,
  asserting direction per tone and the minimum across all 21 — a single
  average ratio would have passed the exact version that shipped wrong.

## A rim is the fill's neighbour toward the page, and a callout is not a panel (2026-11-26)

- `getAlertVariantTokens`'s `solid` shipped `border: "border-transparent"`,
  which measures **1.000:1 against its own fill and 1.000:1 against the page** —
  not a weak edge, no edge. A single card survives that on the fill's own
  luminance; a `stacked` deck does not, because the only thing the `gap` shows
  of the card behind is another identical `{c}-400` fill, and agreement is
  invisibility. The answer is the fill's neighbour **on the ramp, one rung
  toward the page** (`{c}-600` light / `{c}-500` dark over the `-700` / `-400`
  fill: 1.239 / 1.216 against the fill, 2.931 / 3.704 against the page, worst of
  21 tones). The rung one step *past* the fill (`-800` / `-600`) cleared both
  ratio floors — 1.250 against the fill, and 6.875 against the page — and was
  rejected by eye as a frame dropped over the tone. Which is why
  `react/src/theme/alertRim.test.ts` asserts **ordering** (page → rim → fill for
  `solid`, page → fill → rim for the pale `tonal`, whose rim has to pass the
  fill to be seen at all, the law `tonalRim.test.ts` already holds Panel to),
  and pins the rejected rungs as canaries that must keep failing: floors alone
  would have shipped the frame.
- `tonal` was first built by borrowing `getPanelToneStyles`'s `tonalBg` /
  `tonalBorder` — "one word for one surface" — and that was wrong, because the
  two objects are not in the same conversation. A `Panel` sits inside content
  someone is already reading; a toast arrives unannounced in the corner of
  someone's work. Measured as fill-vs-page, Panel's tint is **1.099** light /
  **1.138** dark: a card made of air, exactly what the review said. The callout
  now declares its own opaque pair (`{c}-200` / `{c}-800`, **1.164** / **1.179**)
  and keeps the *law* rather than the palette, with a test that fails if the two
  converge again. Re-declining the two measured alternatives: dark `{c}-900`
  lifts every copy pair but is the page's own darkness on the neutrals, so the
  card stops being a tone, and `{c}-100` clears the rim bar by two hundredths
  and belongs to `subtle`.
- Copy is measured **per role, not per card**: title and body at 4.5:1 (AA
  small text), the intent glyph at 3:1 (WCAG 1.4.11 — it is a graphical object,
  and the test says so in the bar it asserts, rather than quietly failing at
  4.123). Which needed `paint()` in the new `react/src/theme/paletteProbe.ts` to
  take a `props` filter: a surface string carries `bg-…` **and** `text-…`, and
  measuring a fill against its own `text-white` is a tautology dressed as a
  test. The probe is shared with `tonalRim.test.ts` on purpose — two suites
  hand-parsing the same composite is two chances to be wrong about it.
- The same sweep found `solid`'s detail at `text-white/90` landing at
  **4.31–4.36:1** on yellow, lime and green: the alpha did the damage the shade
  had been chosen to avoid. Now `/95` (worst 4.613) — a secondary line is still
  copy, and the fill pays for it in alpha rather than shade.
- Walking `getAlertVariantTokens` from `themeSafelist.test.ts` turned up five
  shapes the generator had never emitted, including `dark:hover:text-{c}-950`:
  `solid`'s dismiss has been hovering **to its own rest colour** for its whole
  life. A missing rim shape is quieter still — the border falls back to
  `currentColor`, so a rim test would have measured a colour the stylesheet
  never contained. Every colour token table has to be walked there, and the
  guard is only green against a rebuilt `dist/index.css`.
- A toast's close button sat a full padding-step off its own border, which reads
  as a control parked in the card's top-right quadrant. The fix is a
  `closeInset` field on `ToastSizeTokens` (half the card's padding back, on both
  axes — one axis only reads as a misalignment) and a box one rung narrower,
  with the ladder **bottoming out at 24px**: WCAG 2.5.8's minimum target, so
  "make the × smaller" has a floor, and the floor is a number rather than a
  preference. Geometry in the table, not in the component, or the table stops
  being the description of the card.
- "Give me more width" was not a missing feature: `ToastViewport` has owned a
  `width` prop since the component existed (the deck's column, every card at
  `width: 100%` of it), and the playground had it hard-coded. Check whether the
  lever exists before adding one — and when a control has to be added, keep it
  off the axes the others move: `Size` is type-and-padding, width is the column,
  and the caption now says so beside both.

## A labelled control's height is its tallest flex item, so the glyph — not the label — was sizing the Button (2026-11-27)

- The FilterBar's ghost "Clear all" read as the smaller control next to its
  outline "Add filter", and both were the same `Button` at the same `size`.
  Measured in Chromium: **42 vs 46**. A labelled Button is a flex row, so its
  height is **the tallest item plus the vertical padding** — and the shared
  control scale hands the glyph a box one rung taller than the size's bare text
  line (`md`: `h-6` = 24 over `text-sm`'s 20). Every control that never carries
  an icon therefore stood 4px below its identical twin that does — at every size
  except `xs`, where the glyph and the line already agreed, and by 8px at `xl`.
- The fix is typographic, not a height ladder: `ControlSizeTokens.text` now
  carries a `leading-*` **equal to that row's `icon`** (leading-4/5/6/7/8 ⇔
  h-4/5/6/7/8), so the line box is the taller item whether or not a glyph is
  present, and an icon costs width, never height. Rejected: a per-size
  `min-h-[…]` ladder in the component (a second table to keep in step, and it
  would have to guess the variant's border), dropping a labelled button's glyph
  one rung (breaks the scale's own promise that icon dimensions are *identical
  across controls* — IconButton's 24px glyph would stop being Button's), and
  `height` on the button (clips a wrapping label). `Select` was already fixed
  this way — make the line box equal to the region that centres the content —
  which is the argument for putting it in the table rather than in `Button`.
- The border stays. `outline`'s 1px rim lives inside its box, so a bordered
  primary is still 2px above a borderless secondary beside it: too subtle to
  re-cut every outline control in the kit for, and not what the row was
  complaining about. Where the actions belong to one group, the group owns it —
  `.fb-actions` is now `align-items: stretch` (was `center`), so each button
  takes the group's box, and the result summary opts back out with
  `self-center`: its 1px rule is a divider, and a full-height one outshouts the
  buttons it follows.
- Both halves are invisible to jsdom, which has no layout engine.
  `Button.test.tsx` asserts the *pairing* (`leading-N` ↔ `h-N`, per size, on the
  rendered control); `.qa/filterbar-button-height-qa.mjs` measures 30 size×variant
  boxes in the demo and prints the Δ column. **Its first green run was a lie**:
  the demo `@import`s `../../dist/index.css`, and the stale build contained no
  `.leading-8` rule — four sizes looked fixed and `xl` still measured 8px apart.
  Rebuild the stylesheet (`npx @tailwindcss/cli -i ./src/styles.css -o
  ./dist/index.css`) before believing a layout probe; same trap as the safelist
  guard.

## A pass-through prop is only exposed if the playground can turn the knob (2026-11-27)

- `FilterBar` spreads `{...searchProps}` onto `SearchBar`, so `debounceMs` and
  `autoSearch` were reachable, typed and unit-tested since the component existed
  (`FilterBar.test.tsx` debounces with fake timers and gates on Enter), and the
  props table named both. What was missing was the **playground**: one inverted
  `manual` toggle buried in the *Behavior* group, and no debounce control at all
  — the two search timings were invisible on the one surface whose job is to show
  them. Both now sit in the **Search** group beside the variant and the accent,
  spelled the way `SearchBar` spells them (`Debounce (ms)` number input,
  `Auto search` switch — the same words `SearchBarPlayground` uses), and the
  props row carries `default: "debounceMs 400 / autoSearch true"`. Grepping the
  prop name in the docs page is not proof of exposure; open the playground.
- `.qa/filterbar-search-props-qa.mjs` proves the wiring, not the markup. The
  observable is the bar's `[role=status]` summary: the playground filters its own
  list from `onSearch`, so that text can only change **when the callback fires** —
  set 400 → fired at 437ms, set 1500 → 1535ms, timed from the last keystroke at
  20ms polling; `autoSearch` off reads as "typing changed nothing for 900ms,
  Enter changed it in 159ms". A test asserting only the input's value would have
  passed with `debounceMs` never leaving the playground.
- Two things bite in that probe. `.fb-search` **collapses itself** when the field
  is empty and loses focus, and focusing the debounce input *is* losing focus —
  the field goes `inert` mid-run and every later `fill` times out, so re-open the
  trigger before each entry. And the `Auto search` switch is an `sr-only`
  checkbox under a styled `<span>`, so `getByRole("switch").click()` is
  intercepted: click the `ToggleRow` `<label>`, and read state with
  `isChecked()` — a `role="switch"` checkbox carries no `aria-checked`.

## `::-webkit-scrollbar` sizes each bar along its own axis — a `w-*`-only constant left the horizontal one massive (2026-11-27)

- `width` thins the *vertical* bar; the *horizontal* bar is sized by `height`.
  `THIN_SCROLLBAR`/`THIN_SCROLLBAR_FIELD` carried only `w-1.5`, and the
  docblock's contract that "scrollers that also scroll horizontally add their
  own `h-*`" had exactly zero honourers. Every `overflow-auto` body that met
  content running wide — a `Panel` over a card list, Tabs panels — grew a
  ~15px browser-default bar wearing the kit's rounded thumb: a fat grey slab
  under each card, which is what the report looked like. `h-1.5` is inert when
  nothing scrolls sideways, so both axes belong in the shared constant, not in
  a per-scroller addendum nobody writes.
- The contract could rot precisely because its consumers re-typed the string
  instead of importing it — the drift the constant's own comment claimed to
  prevent. Ten scrollers in vue (Panel, Modal, InlinePanel, InfiniteScrollPanel,
  SmartInput, SideMenu, CollapsiblePanel, ConnectionFlowSvg) and both kits'
  HelpButton now import the constant; `@source "../../common/**/*.ts"` keeps
  extraction working. Grep for `::-webkit-scrollbar\]:w-` without a matching
  `h-` when auditing.
- While there: vue `Tabs` and both `HelpButton`s still wore
  `scrollbar-thin scrollbar-thumb-*` from the never-installed
  `tailwind-scrollbar` (the 2026-08-21 lesson, recurring) — those bars were
  *fully* native on both axes, and `scrollbar-width: thin` must not be added
  alongside webkit pseudo styling, since Chrome ≥121 disables the pseudo
  styles the moment `scrollbar-width` is non-`auto`.

## `aria-expanded` is the open-state carrier a trigger already publishes — derived hover paint, structural tooltip suppression (2026-11-27)

- Three `MenuButton` reports (tooltip floating over open rows, ghost trigger losing
  its fill, caret hugging the text) all resolved to *ownership*, not styling: who
  owns the disclosure attribute, who owns the fill while open, who owns the right
  edge. `Menu` already publishes `aria-expanded` on whatever it is handed as a
  trigger, so `getButtonOpenClasses` derives the open paint from the variant's own
  hover token (`getButtonHoverClasses` with `hover:` → `aria-expanded:`) instead of
  adding a second colour table that can drift. Tailwind v4 ships `aria-expanded:`
  natively (compiles to `[aria-expanded="true"]`), so no CSS was authored, and
  because the rule rides the attribute rather than component state,
  `DropdownButton`'s caret inherits it for free. Skip the paint for `active`
  (already owns the on-state), `accent` and glass (build their own fill).
- The rewrite regex needs `:` in its boundary class: `/(^|\s)hover:/g` silently
  leaves `dark:hover:bg-x-500/10` untouched — the `dark:` prefix means `hover:` is
  preceded by a colon, not whitespace, so light mode looked right and dark mode
  shipped nothing. `/(^|\s|:)hover:/g` keeps `group-hover:`/`peer-hover:` alone
  (hyphen, not colon) and converts the whole chain. Unit-test the *dark* token of a
  derived class, not just the light one.
- A derived class is still a template literal, so it is invisible to the scanner:
  without `@source inline("aria-expanded:bg-{…}-{100,800}")` (plus the `dark:` and
  `text`/`underline` shapes) in `scripts/generate-safelist.mjs`, the DOM carries the
  right class and paints nothing. `themeSafelist.test.ts` is the backstop — it only
  runs against an existing `react/dist/index.css`, so extend the *generator*, then
  rebuild, then let the walk tell you which shapes were missing.
- Tooltip suppression has to be structural. `tooltipDisabled` only reaches the tip
  the component owns; an author hand-wrapping `<Tooltip><MenuButton/></Tooltip>`
  anchors the tip to `Tooltip`'s wrapper span, the cursor never leaves the trigger
  so no `mouseleave` fires, and the tip sits on top of the rows it describes.
  `Menu` now also stamps `data-menu-open` (a data attribute, so a plain `<button>`
  trigger is not handed an unknown prop onto the DOM) and `TooltipWrapper` asks
  `anchorsOpenSurface(anchor)` — `closest` *or* `querySelector`, which is what
  catches the wrapped case — at the moment the delay elapses, plus a
  `MutationObserver` on the anchor while visible. Checking only at show time leaves
  an already-visible tip stranded; checking only with the observer lets a pending
  timer paint over the rows.
- `Button` centres its slots (`justify-center`), so a trigger that must pin an
  affordance to the right edge needs a flexible copy column: the title/subtitle
  span is now `flex-1 min-w-0` and the pill carries `shrink-0` in both its raw-node
  and config forms. Without that, a pinned `width` parks the whole group in the
  middle and the caret lands beside the words — which is what `align` is for; it
  moves the copy (`items-*`/`text-*`) and never the caret.
- Two build traps this surfaced: `cloneElement`'s props are typed against the cast
  element's props, so a `data-*` attribute must be declared in that cast type
  (`type TriggerProps = React.HTMLAttributes<HTMLElement> & { "data-menu-open"?: string }`)
  or only the `tsup` **dts** build complains — vitest passes, `npm run build` fails
  with TS2769. And the playground/demo import `../../dist/index.css`, so no CSS or
  theme change is visible to anyone until `cd react && npm run build` has run; an
  app that bundles Tailwind itself instead needs `common/safelist.css` plus
  `@source` over the kit sources. In this sandbox vitest needs `TMPDIR` pointed
  inside the workspace (`~/.cache/go-tmp` is not writable).

## A chip gets one animation per event: measure every frame, animate only when the row changed shape (2026-11-27)

- "The filter pills animate twice — right to left, then a second later left to
  right" was true and measurable: a chip's entry ran `css-Transition
  grid-template-columns dur=380` at t=5758ms, and **`waapi-flip
  translateX(48px) → 0 dur=320` fired at t=6688ms** — the same row replaying a
  48px slide ~930ms after the chip had already landed. Three separate faults in
  `FilterChips` piled up to produce it, all found by hooking
  `Element.prototype.animate` and polling `getAnimations()` on `[data-chip]`
  (`.qa/filterbar-chips-qa.mjs`), because no amount of reading the JSX ranks
  "which of these two systems moves this node, and when".
- The FLIP's `useLayoutEffect` had **no dependency array**, so it also ran on the
  render the exit timer schedules ~900ms after any chip change, comparing today's
  geometry against positions recorded mid-transition and animating a difference
  that had already been paid for. But simply keying the effect on the chip list
  was wrong too, in the opposite direction: FLIP's before-state must be *the
  previous frame*, so a measurement that skips commits leaves a stale `left`, and
  the next real chip change bills that stale delta to an innocent neighbour (a
  `status` chip slid 48px for a reflow the search region had done long before).
  The contract is now **measure on every commit, animate only on a commit that
  changed the row's shape** — ids *and* labels, since a widening label is the one
  thing the CSS column collapse cannot animate and the only thing the FLIP is for.
- Two layout faults hid behind it. `[...chips, ...ghosts]` **appended** the
  still-mounting exiting chip, so removing a middle chip teleported it to the end
  of the row and its neighbours jumped a whole frame before anything animated; the
  merge now refreshes each slot in place and leaves a departed chip in the slot the
  stylesheet is collapsing. And a chip whose column has collapsed to `0fr` still
  owns **one row `gap`** until it unmounts, so the row snapped a further 8px about
  a second after the chip had visually left — `--fb-gap` is now declared once on
  `.kit-filter-bar` and an exiting chip hands its share back with a transitioned
  `margin-*: calc(-1 * var(--fb-gap))`, with `:first-child` / `:last-child`
  corrections because *whichever neighbour exists* is the one that loses the gap.
  Unmount is then geometrically a no-op.
- Timings came from the spring, not from luck: the FLIP hard-coded `320ms` and the
  ghost a `900ms` timer, while the bar animates on `CONTROL_SPRING_TOKENS[spring]`.
  `precise` *is* 320 and `gentle` *is* 900, so both constants matched some preset
  by accident and disagreed with the default (`snappy`, 380). Both now read
  `motion.duration` / `motion.easing`, with one named 32ms grace frame so the timer
  never clips the collapse. `QA_REDUCED=1` checks the part that matters there: the
  exit timer must not depend on transitions, which `prefers-reduced-motion`
  switches off — chips still leave, nothing gets stuck.
- Two probe traps worth keeping. Below ~1500px the docs playground's bar **wraps**,
  and a 224px inline text field jumping between lines moves the whole chip row
  sideways 48px — a false lead that looked exactly like chip motion until the trace
  also printed `.fb-filters`' own children (`QA_W=1680` for a clean run). And
  sampling every node's `getBoundingClientRect` in a loop, on top of Playwright's
  actionability waits, sat past four minutes without printing: bound probes with
  `timeout 200` and trace the nodes you actually care about.

## DiagramFlow's complex-scenario pass: keep the old DOM byte-identical by making every new pixel opt-in (2026-12-03)

- S96 (K1–K6: shapes/fills, border ports, connector styles + caps, nested/collapsible
  groups, states + badges, viewport/minimap/export) shipped against an unedited
  99-test `DiagramFlow.test.tsx` whose snapshot must not move. Every one of the 66 new
  tests lives in a sibling file (`DiagramFlow.shapes/ports/lines/groups/states/viewport.test.tsx`),
  and every new element renders only when a graph *asks*: the cap layer draws
  **explicit** caps only (`edge.sourceCap ?? 'none'`), derived arrow caps stay markers,
  badges/state icons render behind a truthiness gate, the scroll listener attaches only
  when `onViewportChange || minimap` exist. `TestNoRefUseMeansUnchanged` pins the whole
  idea by diffing rendered HTML with and without a ref — `forwardRef` costs zero DOM.
- Three jsdom traps cost real time and are worth remembering. (1) The harness's `TMPDIR`
  is read-only, so every vitest run needs `TMPDIR=$PWD/node_modules/.tmp` or jsdom dies
  with ENOENT. (2) `getComputedStyle().getPropertyValue('--custom')` is catastrophically
  slow in jsdom — a rim-sync probe calling it per node hit the 5s timeout; gate custom-
  property reads behind a cheap `querySelector(...)` truthiness check. (3) React emits
  `markerStart`/`markerEnd` props as `marker-start`/`marker-end`; tests must read both
  spellings or they "prove" markers are missing.
- Undo round-trips need `toEqual` against the *original*, which means the operation must
  restore the exact key set: `{...group, collapsed: false}` fails because `collapsed`
  now exists where it didn't. The fix is a delete-on-default pattern —
  `(({collapsed: _o, ...rest}) => rest)(group)` — not a conditional value.
- Two rules that keep states honest rather than decorative: the `dimmed` cue is a fixed
  `opacity: .65` (measured ≈7:1 against both themes' surfaces, safely above the 3:1
  AA-large bar) and warning/error states add *glyphs in the DOM*, so forced-colours and
  greyscale keep the cue — a CSS-only colour change could not. Both live in
  `states.ts` with a `@media (forced-colors: active)` block in `diagram-flow.css`.
- `exportImage` builds its SVG from the **model**, never from the live DOM. That single
  choice makes "excludes the inspector and editing chrome" a structural guarantee
  instead of a removal list, keeps the export deterministic, and makes it jsdom-testable
  (SVG Blob text assertions; PNG needs a real canvas and is only smoke-covered).
- Perf bound, measured rather than felt: 200 nodes + 199 edges render in ~2.1s and a
  node click costs ~350ms in jsdom (≈4ms/node of re-render). Named bounds in
  `TestHundredsOfNodesStayInteractive` are 3s/600ms with the measured numbers in the
  failure messages — jsdom is the slow floor, not the shipping target.
- Shapes must keep one geometry contract in two places: the outline path and the port
  anchor. Bounding-box anchors made connectors visibly detach from hexagon slants, pill
  caps and cylinder arcs — the fix is a single parameter source (`hexB`, `cylinderRy`,
  `actorR`…) that both the `d`-builder and `diagramFlowShapeOutlinePoint` read, an
  optional `shape` threaded through `ports.ts`, and `PathEndpoint.anchor` so the
  orthogonal router starts on the outline while the box keeps driving obstacles. The
  docstring claim "every outline passes through the side midpoints" is a *test*: the
  actor head broke it until the head circle moved to (w/2, r).

## A `none` panel carrying a tone still paints — so the ladder's floor belonged on the force path, not in `TINTED_VARIANTS` (2026-12-07)

- `Panel`'s `none` variant is not "no fill" when a tone is set: `fillClasses` falls
  through to `palette.subtleBg` (`react/src/components/Panel.tsx:961-966`), the same
  `bg-{c}-50/80 dark:bg-{c}-500/10` the `subtle` variant wears. So
  `nestedPanelSurface`'s `TINTED_VARIANTS` — the set that decides who may wear the
  depth washes — calls a toned `none` untinted while the component paints it as
  tinted. `ActivityFeed variant="none" tone="none" rowTone="zinc"` inside a
  `SidePanel surfaceTone="neutral"` is the report this came from: a `zinc-50/80` row
  on a near-white ground is a ~2% step, and `raisedSurface`, the documented way back,
  was a no-op because the floor tested `tinted`.
- The tempting one-line fix — admit `none` to `TINTED_VARIANTS` — is wrong twice over.
  It makes the *auto* ladder fire, so every nested toned `none` card across ~50 Panel
  consumers suddenly gains a wash nobody asked for; and it still needs `matches` to
  exclude it, since that demands `tinted`. The gate lives beside the floor instead
  (`const paintable = tinted || (variant === "none" && tone !== "none")`, read only by
  `force && paintable`): an ask can now floor at step 1, the auto rules never see the
  condition, and an untoned `none` — which paints nothing — stays the documented no-op.
- Rows and sub-rows had drifted apart without anyone noticing: sub-rows hard-apply
  `NESTED_PANEL_WASH[1]` (`react/src/components/ActivityFeed.tsx:716-722`) while rows
  could only *earn* a step by matching their parent. Same card, two elevations, and
  only one of them findable. `rowRaisedSurface` makes the ask explicit rather than
  automatic — auto-flooring would have repainted every feed already setting `rowTone`
  on a `none` card and dimmed its copy 4%.
- Vue's `rowView` fed the rows from `props.raisedSurface` — the **card's** knob — so
  lifting the card lifted the rows and vice versa, while React never wired it at all
  (`ActivityFeed.tsx:1050` hands it to the card Panel only). When a card-level and a
  row-level prop share a stem, grep which one each renderer actually reads; a
  "works in React, broken in Vue" report is often a name collision.
- Three mechanics traps. (1) jsdom cannot show a 4% wash: assert the overlay's
  classes on `:scope > [data-nested-panel-wash]` instead, and remember `element.className`
  is a *string* — `?.className.toContain(...)` throws `TypeError: ... is not a
  function` where you meant `?.classList.contains(...)`. (2) Before inserting a test
  "after the rowTone test", `grep -n "^  describe("` first: in `ActivityFeed.test.tsx`
  the row-surface tests live inside `describe("scrollable body (maxHeight)")`, so the
  new ones got filed there too. (3) In a playground, a helper component defined in the
  body is a fresh type each render and remounts the preview — feed filters and open
  disclosures vanish on any keystroke. Return JSX from a function instead
  (`const shell = (feed: ReactNode) => …`), the pattern `override` and `dotsMenu`
  already use in that file.
- `SidePanel` spells its surface knobs apart from `Panel`: `surfaceTone: SurfaceTone`
  drives the fill (`SidePanel.tsx:338`, code default `none` at `:467` against a JSDoc
  that says `neutral`) while `tone: TrueColor` is only the handle accent. A
  `SurfaceToneControl` belongs on the former.

## A hover rim drawn outside the edge is the first pixel a scroller takes (2026-12-07)

- Reported from Aeon's Changes tab (`theme.ActivityFeed`: `variant`/`tone` `none`,
  `rowVariant: "simple"`, `rowTone: "neutral"`, `padding: "sm"`, hover and active hue the
  person hue): the hovered row's rim painted on the top and the right and simply was not
  there on the left and the bottom. It is not a colour problem — the rim was *drawn* and
  then clipped. `getSurfaceHoverTokens()` emits its ring rim as `hover:ring-1` with no
  inset, and a ring is a box-shadow: it paints **outside** the border box. Every Panel
  clips with `overflow-hidden` (`Panel.tsx:1310` already says this about the focus ring),
  and a content row is flush with whatever scrolls it — `.qa/panel-row-rim-clip.mjs`
  measures the feed row's nearest clipping ancestor at `left: 0, right: 0` with
  `padding: t0 r0 b0 l0`. The Panel body's own scroller carries `pr-1`
  (`Panel.tsx:1159`), which is the *only* reason a right-hand rim survives in a mount
  that has no inner scroll wrapper: the rim's completeness was an accident of the
  scrollbar gutter. Fix in the token, not in the row: `hover:ring-inset` beside the width
  (`Theme.ts:1387-1390`, rule 4 of the getter's docblock). Padding on the `<li>` was the
  other candidate and is the wrong altitude — it shifts the rows, needs bottom room for
  the last row too, and leaves every other Panel in a scroller with the same cut edge.
  Inset is also what the other two state rims already answer: `focus-visible:ring-2
  focus-visible:ring-inset` (`Theme.ts:1208`) and the selection rim `outline-2
  -outline-offset-2` (`Theme.ts:1427`).
- Two build traps sit between a theme edit and a browser read, and both let a probe lie:
  1. **`hover:ring-inset` is a static class, so it must be *named*.** Tone-built classes
     come from `scripts/generate-safelist.mjs` → `common/safelist.css`, which
     `react/src/styles.css:7` imports. A class no scanned source spells is emitted by
     nothing, and the class silently does nothing on the element. Add the `@source inline`
     line to the generator (the file is marked generated), re-run it, and only then
     rebuild.
  2. **`react/dist/index.css` is a build artifact, and `react/demo` imports *it***
     (`react/demo/src/index.css:3` → `../../dist/index.css`), while the JS is aliased to
     `react/src`. So a `Theme.ts` edit hot-reloads the class *names* into the DOM while
     the stylesheet behind them stays whatever was last built — tsup's `onSuccess` runs
     `npx @tailwindcss/cli -i ./src/styles.css -o ./dist/index.css`
     (`react/tsup.config.ts`), which is also why that file's mtime is the truth. A probe
     run against a stale `dist` reports a rim that is really the old outer ring: same
     colour, wrong side of the edge. Rebuild the CSS before believing any rim read.
  A long-running demo server adds a third: the 5175 server kept serving a stale
  transformed `common/theme/Theme.ts` even after `touch` — Vite watched `react/src` and
  not `common/**`. Measure on a fresh server (`npx vite --port 5177` from `react/demo`)
  and confirm with `curl …/@fs/.../common/theme/Theme.ts | grep -c hover:ring-inset`.
- What to read in the page. jsdom computes no colours and no geometry, so the honest pair
  is (a) `getComputedStyle(row)['--tw-ring-shadow']`, which must *start* with `inset` —
  Tailwind v4 bakes the keyword into the shadow, and `--tw-ring-inset` reads empty even
  when the rim is inset, so reading that var says nothing; and (b) a clipper walk: for the
  row, walk `parentElement` while `overflowX/Y === "visible"` is false, and report the
  per-side gap between the row's rect and the ancestor's rect plus its `padding-*`. A
  side at `0` with an outside ring is a side that cannot paint. Then screenshot at
  `deviceScaleFactor: 4` clipped to the row — a 1px rim is invisible at 1x, and the whole
  bug was 1px.

## A tooltip dismissed only by the trigger's own handlers strands the moment the window is no longer there (2026-12-07)

The stuck-tooltip report (alt-tab away with a tip open, come back, the tip
outlives everything) was structural, not a race: dismissal rested on the four
handlers cloned onto the trigger (`mouseenter/mouseleave/focus/blur`), and the
browser stops delivering precisely those. An inactive window receives no mouse
events, so `mouseleave` never fires; and alt-tab blurs the *window*, not the
element — the trigger stays `document.activeElement`, so no `blur` either.
Handlers on the trigger can never dismiss what happened outside the trigger.

The fix is a dismissal net (React/Vue shared in
`common/tooltip/dismissal.ts`): open-claims are two independent booleans
(`hover`, `focus` — a mouse leaving must not pull down a keyboard-held tip),
and while any claim or a pending reveal is alive, window-level capture
listeners watch blur, `visibilitychange`, Escape, any `pointerdown`, pointer
geometry against the anchor's **live** `getBoundingClientRect` (stale-rect
re-place was its own stranding), and the anchor's `isConnected`/disabled
state. `pointer-moved-away` ends only the hover claim; every other reason
collapses fully. A tap never opens a tip: a tap is `pointerdown`→`pointerup`
then a synthesised mouse sequence, so `pointerdown(pointerType: touch)`
stamps a timestamp and the hover handler discounts `mouseenter` for 700 ms
(the same guard kills touch's synthetic enter); a click's follow-up `focus`
must not re-arm what the same click just dismissed — 500 ms press guard.

GOTCHAS, each one cost a test run:

- **Epoch-zero timestamps.** `performance.now()` starts at 0 on a fresh page
  (and under fake timers), so a press/touch "last seen" ref initialised to
  `0` makes every hover in the page's first 700 ms look like a tap's
  synthetic enter. Guard-timestamp refs init to `-Infinity`, never `0`.
- **Window-level listeners turn leaked mounts into crashes.** The Vue suite
  clears `document.body.innerHTML` in `afterEach`; a component never
  unmounted then has its Teleport anchor yanked out from under it, and the
  net's window listeners stay attached — the *next* test's `blur`/`keydown`
  fires `hide()` on the orphan and the renderer dies on `insertBefore` of
  null. Any component that listens on `window` demands an unmount-everything
  `afterEach` (track every `mount()`, unmount in `afterEach`, tolerate
  double-unmount).
- **`vi.mock`-style `mockReturnValue(rect)` pins the first object.** A
  scroll test that reassigns its `rect` and re-measures needs
  `mockImplementation(() => rect)`, or the live-rect fix under test never
  actually sees the new rect.
- **Kit docs quote component sources verbatim.**
  `truncatedTextFixture.tsx` excerpt groups and `badgeIconPreview.test.tsx`
  (`/onFocus:\s*show/`) pin literal lines of `TooltipWrapper.tsx`; renaming
  handlers means updating the quotes in the same commit, and the page's
  i18n check bans the literal `…` character anywhere in the wrapper file.
- **jsdom delivers window/document capture listeners for bubble-dispatched
  events** — `window.dispatchEvent(new Event("blur"))` inside `act()` is a
  faithful alt-tab repro; the failure mode is in the component, not the
  dispatch.

Both kits gained the `data-menu-open` MutationObserver guard (Vue had none —
the React-only parity gap the same audit caught), pending-reveal re-checks
(`disabled`/open-menu at timer fire, not just at arm), and mirror suites of
the net: React 63 + Vue 23 tooltip tests green; specs in
`docs/superpowers/specs/2026-12-07-tooltip-dismissal-net-design.md`.


## A layout switch must *replace* the property it flips — `classNames` cannot settle a same-property pair (2026-12-08)

- `classNames(row, "items-start")` does **not** beat `row`'s `items-center`.
  Both classes ship, and the winner is whichever appears later in the generated
  stylesheet — not the leftmost argument. A density/layout switch therefore has
  to be two *complete* token sets that never overlap on one property: `row`
  carries `items-center h-9 gap-2 …`, `rowStacked` carries
  `items-start py-1.5 gap-2 …`, and the row's own base literal had
  `items-center` **removed** so the pair can never both be emitted. Same trap
  for the chevron's box: `h-6 w-6` vs `h-5 w-6`.
- The whole `TreeSizeTokens` object is the place to write both sets, as literal
  strings. Tailwind scans source, so `rowStacked`/`firstLine`/`tagRow` are
  complete class literals beside their one-line siblings — a template-composed
  class name would be invisible to the build and silently unstyled.
- Gate the branch on "does this row actually stack" (`tagPlacement === "below"
  && node.trailing?.length`), not on the prop alone: an untagged row keeps
  `h-9 items-center`, so a list with nothing to report keeps its old pitch and
  the 43 pre-existing `Tree` tests passed untouched.
- **`src/styles.contract.test.ts` scans comments too.** A doc comment reading
  `/** The name → pill-strip gap. */` is a `pill-`-prefixed token under
  `CONTRACT_PREFIXES`, and the guard demands a `.pill-strip` rule in the
  `styles.css` closure — prose fails the build. Same bug sits in a
  `WorkflowTracker/surfaces.ts` comment today (`panel-wide`, from `aaf4b494`).
  Avoid a hyphenated word that opens with `fb-`, `pill-`, `panel-` or
  `startup-stage-` anywhere in `react/src`, comments included.
- **jsdom drops a CSS declaration it cannot parse**, so an unparseable inline
  style is untestable: `mask-image: linear-gradient(to right, #000 0, #000
  calc(100% - 0.75rem), transparent 100%)` comes back as `""`. Write each edge
  fade as its own gradient running *in from* the edge it hides —
  `linear-gradient(to left, transparent 0, #000 0.75rem)` — which needs no
  `calc()` (a gradient holds its last stop's colour past the final stop) and
  intersects the two of them with `mask-composite: intersect` rather than
  adding them, where a union would hide nothing. jsdom keeps `maskImage` but
  silently drops the `WebkitMaskImage` twin: assert the unprefixed one.

Both rows wear the same `TreeItem.trailing` data either way — placement is a
layout decision, not a data one, which is why `tagPlacement` lives on `Tree`
and `FileTree` forwards it; spec and plan in
`docs/superpowers/specs/2026-12-08-filetree-below-tags-design.md` and
`docs/superpowers/plans/2026-12-08-filetree-below-tags.md`.

## A placeholder is not a name, and `autoSearch: false` hands `onClear` to whoever embeds the field (2026-12-08)

Embedding `SearchBar` inside `FileTree` as the folder's search turned up four
things the props table does not tell you:

- **A placeholder names nothing.** `computeAccessibleName` on a
  `placeholder`-only `<input>` returns `""` with this repo's
  `dom-accessibility-api`, so `getByRole("textbox", { name })` finds no element
  and a screen reader announces a bare edit box whose hint vanishes under the
  reader's first keystroke. When the input belongs to another component that
  exposes no `id` to point a `htmlFor` at, wrap the component in a `<label>`
  carrying an `sr-only` span: the implicit association takes the label's first
  labelable descendant, and `SearchBar`'s input is that, since its ✕ is
  rendered after it. `FilterBar` renders `SearchBar` with a placeholder alone
  and has the same silent gap today.
- **`autoSearch={false}` deletes the only wire that fired while typing, which
  moves `onClear` onto you.** `SearchBar`'s ✕ and Escape run `handleClear`,
  which empties the field, calls `onClear` and refocuses — and never calls
  `onSearch`; only the *typed-to-empty* path calls `onSearch("")`, directly,
  outside the debounce effect. So an embedding component that owns the filter
  must wire `onClear`, or the box reads empty over rows still filtered by the
  term nobody can see the source of. Read the page's `onClear` off the spread
  object and chain it after yours — spreading it and then overriding is what
  lets both run.
- **Keep the field mounted, `hidden` and `inert`.** Unmounting an uncontrolled
  field when its trigger closes throws away what the reader typed, and strands
  the trigger's `aria-controls` on an id that no longer exists. `FilterBar`
  already keeps its search region this way; a second embedding got to copy the
  contract instead of rediscovering it.
- **Two testing traps, both of them mine.** A recursive filter keeps the
  *ancestors* of a hit, so after a re-root the folder merely containing a match
  stays on screen — assert the rule, not the intuition that "nothing matches".
  And `getByText` matches an element's own text nodes, so a sentence with a
  `<b>` count inside it matches nothing: assert on
  `document.body.textContent`, or scope with a function matcher.

The spec and plan for the feature are
`docs/superpowers/specs/2026-12-08-filetree-search-design.md` and
`docs/superpowers/plans/2026-12-08-filetree-search.md`.

## A docs page stacks feeds, so a probe that scans the document credits the wrong instance (2026-12-08)

`.qa/feed-row-accent-preview.mjs` asked the playground to give one row an
`accentBar`, then counted `[data-accent-bar]` under `li > section` and reported
**three**. Nothing was wrong with the feature: the other two belong to the
AuditLog `ExampleCard` two screens below, which wears edges on its own two
entries. A docs page stacks several instances of the very component under test —
often over the same fixture, so even the row text matches — and a document-wide
`querySelectorAll` silently merges them.

What this cost, and what fixes it:

- Scope to the stage the playground owns. Walk up from a control-column label to
  the *first* ancestor containing `li > section`; that is the grid holding the
  controls and the preview together, and nothing under an `ExampleCard` is in it.
  Assert the count inside that root, not on `document`.
- The scope has to be computed **inside** `page.evaluate`. Handing it in from Node
  passes a serialised `undefined` and the first `querySelectorAll` throws
  `Cannot read properties of undefined` three frames into the page.
- A control that exists only while a toggle is on — here `Accent hue` under
  **accent bar** — needs its own `waitForFunction` on the label after the click.
  `networkidle` settles long before React re-renders the conditional row, and
  `selectOption` then fails as "no <select> under …", which reads like a wrong
  label and is really a missing render.
- The measurements that made the feature trustworthy at 4× DPR: bar `width: 2` at
  `rowCorner: rounded`, `height` equal to the row, `top/bottom/left` offsets of
  `0` (it is the row's edge, not an inset decoration), `toDot: 10` (edge and dot
  read as two marks), the dot's own class still `bg-blue-500` under a violet
  edge (the bar never inherits `tone`), and `overflow: hidden` on the row — the
  clip that keeps the bar inside the corner.

The feature and its spec: `docs/superpowers/specs/2026-12-07-activityfeed-item-accent-bar-design.md`.

## An AA-passing ink can still not read as ink — the dark solid's copy left its fill's hue (2026-12-11)

The report from a consumer app: three dark-theme solid `Button`s (blue, amber,
purple) whose labels read muddy, "too dark, make it easier to read". Pixel
analysis of the screenshots showed fills near the `-400` steps carrying
near-black text at 6–10:1 — *above* AA — and yet blue and purple were the
complaint while amber read fine. The numbers were right and the pair was
wrong: `{c}-950` on `{c}-400` is the fill's own hue taken two hundred steps
down, a duotone, and a duotone at 400-weight label size reads as bleed rather
than glyph. The contrast gate's own matrix said it, once read by tone instead
of by minimum: the cool tones clustered on the gate (indigo 5.14, violet 5.36,
purple 5.39, sky 6.37, blue 5.58) while amber sat at 8.73. A minimum that
passes says the worst tone clears a legal bar; it does not say the set reads
consistently.

What changed, and what did not:

- The dark-side ink of the solid family is now a neutral `black`:
  `dark:bg-{c}-400 dark:text-black` base, `-300` hover, `-300` active, `-200`
  active-hover (the gated `icon` active follows `solid` verbatim, per its own
  comment). Measured minima: 6.73 base (indigo — a third better at the worst
  pair), 10.45 and 14.07 on the transient fills. The kit's fill rule — step
  out of the mid-luminance band, `-700`/`-400` under white — is untouched;
  only the ink moved, from the fill's hue to the page's other absolute.
- Deliberately **not** swept: `Stepper`'s active number, `Checkbox`'s tick,
  `Alert` solid, the tree row's selected fill — all still `{c}-950` on
  `-400`. A tick is a 3:1 graphic; the others were not in the report. If the
  same complaint arrives about one of them, the measurement here already
  covers it.
- `dark:text-black` is a *static* literal inside the same template string as
  the dynamic `bg-${color}-400`s, so the `@source` scan of `common/**/*.ts`
  emits it — no safelist shape was needed, but the published `dist/index.css`
  is generated, not written: a token-string change is only really shipped
  after the Tailwind CLI step runs (`onSuccess` in `tsup.config.ts` /
  `build:css`), and `themeSafelist.test.ts` is only green against a rebuilt
  stylesheet.
- Environment trap, worth one line each: the harness's `TMPDIR` pointed at
  `~/.cache/go-tmp`, outside the sandbox, which turned every browser-launching
  suite into a phantom failure (75 red tests that went green with
  `TMPDIR=<workspace>/.tmp/...`); and running the whole jsdom suite under full
  parallelism flaked the animation-timing previews (42 gaugePreview cases at
  one point) — `--maxWorkers=2`, and re-run failures serially before
  believing them.

The before/after sheet is `.tmp/ink-check.png` (three tones × new ink / old
ink / active state, rendered against the rebuilt `react/dist/index.css`).

**Round two — it was the fill, not the ink.** The follow-up report, a
screenshot of a compact solid button inside an otherwise-dark banner: the
black-ink fix measured 4.85:1 in the consumer's own pixels and *still* "felt
a bit off" at small size on a dark page. The vivid `-400` fill was the
outlier all along: on dark chrome a bright chip reads as a highlight someone
pasted on, whichever ink sits on it — `{c}-950` (5.14 min), `black` (6.73
min), both AA, both chips. The dark solid now mirrors the light one, the
dark-UI primary idiom: **deep saturated fill + white ink**, with the fill
pinned by a per-tone table (`DARK_SOLID_FILL_STEP` in `common/theme/Theme.ts`)
at the lightest step of `-500/-600/-700` that keeps white at AA — the most
vibrancy white tolerates per hue (indigo -500 at 4.58, purple/violet/blue
-600 at 5.3–5.9, red/fuchsia/rose -600 at 4.5–4.8, warm and mid tones -700
at 4.92–5.85, neutrals -500). Hover steps exactly one deeper, min 6.06, so
the hover-rules-in-the-improving-direction invariant holds by construction.
The active state stays the light tile (`-300` + `black`, 10.45): selection is
still a tile, not a hint, and now flips against a dark base instead of
matching one. The gated `icon` active follows `solid` verbatim as its comment
promises. Two new safelist shapes were genuinely required this time
(`dark:hover:bg-{c}-{600,700,800}` + the matching `dark:aria-expanded:`
steps), and `IconToggleGroup.test.tsx`'s leak-check pinned the old literal
(`not.toContain("dark:bg-blue-400")`) — a pin must name the *current* fill
to keep meaning anything. A `not.toContain` on a class the token set no
longer emits is a green tautology.

The general rule this drills in: when a reported pair passes AA but still
"feels off," stop tuning the ink — audit which of the two colors is foreign
to the surface it sits on, and move *that* one.

## A header-less Panel puts its kebab on a line of its own — the `title` ReactNode is the way back (2026-12-13)

Activity Feed rows *are* Panels, so an item's `menu` went straight to the row's
Panel rather than into bespoke kebab markup in the feed. The dots arrived — one
line *below* the content. Nothing had broken: Panel's kebab lives in the header,
and a feed row has no title, so Panel synthesised a header just to hold the
dots. Flip `title` on and they jumped onto the content's line.

The fix was not a new "keep the kebab inline" prop. Panel already owns the
layout that puts the dots on the content line — the title row's
`flex items-start justify-between gap-3` (:1242-1278) — and it renders a
non-string `title` verbatim (:1162-1164). So a kebab row hands its whole
content cluster to `title` and gets the trigger flush-right on its own line at
zero added height, while the feed keeps drawing the row's grammar and Panel
only lays it out. The transferable rule: to place chrome *inside* a
component's layout, hand it the prop that already owns that region instead of
bolting markup beside it. A `ReactNode`-typed surface prop is usually the
region that owns it.

What it costs, measured rather than assumed: an opened row's gap to its
sub-rows moves from the body's 12px to the content column's 16px (`gap-4`,
:1404), and the content gives up the body's `pr-1` thumb-lane refund because
the kebab now owns that lane. Both are the price of using Panel's layout. The
alternative — absolute-positioning the dots out of a header the row doesn't
have — buys the pixels and loses the corner's alignment with every card kebab
in the kit.

What it took to get right:

- Panel builds its body section as `children ? <section…> : null` (:1280). Once
  the content moved to `title`, the natural children expression
  `<>{rowContent}{subRegion}</>` became a *two-null array, not a null*: Panel
  drew an empty body and the column's `gap-4` parked 16px of nothing under
  every kebab row with no sub-items. The branch has to pick the *value* —
  `const rowBody = item.menu ? subRegion : <>…</>` — with `subRegion` itself
  `hasSubs ? <region> : null`.
- Pin that trap by naming the body, not by counting children:
  `row.querySelector("div.pr-1")` is Panel's body section, so `toBeNull()` on
  it says what matters. An earlier `column.children === 1` was green for the
  wrong reason — a `.parentElement` chain from `[data-panel-menu]` lands on
  Panel's `space-y-3` header wrapper, not on the column, so it counted the
  wrong element. `closest("div.gap-4")` names the column honestly.
- Panel's card-action guard is *section*-scoped
  (`isClickOwnedByDescendant(sectionRef.current, …)`, :849), so one guard
  covers both row modes and both need a test: a dots press must not call
  `onClick`, and must not flip `aria-expanded`. They cannot share a test — with
  `onClick` set the row stops being the toggle and carries no `aria-expanded`
  at all, so the fold assertion inside it silently checks nothing.
- Moving content out of the body also silences Panel's dev warning for
  interactive descendants of the body (:870-886). Right verdict — the content
  now sits in the header, where that check never looked — but it reads like a
  regression unless the note exists.

## A card has three sizes and they answer three questions — say which one a prop means (2026-12-13)

`PanelProps.size` finally gave the controls a prop. Before it, the card's
buttons and its kebab were two hardcoded numbers that had never met: the
actions fell through to `size ?? "md"` and the kebab to `size="sm"`, while the
one scale a caller could actually reach was `padding` — so asking for a chunkier
card moved the copy and left the buttons alone. Deriving the control scale from
`padding` was the first attempt and is wrong: inset answers "room around the
copy", which is not a question about buttons. The rule for a container that
carries more than one scale: name each one, and write the other two in the
prop's own JSDoc so the reader cannot confuse them — `padding` is the body's
inset, `size` is the card's controls, `menu.size` is the popup's row density,
and setting one moves none of them. A `size="xl"` drawer has 48px controls and
`xs` popup rows until someone asks otherwise.

What surprised me, in order:

- Destructuring an entry's `size` inside the actions map — `const { size } =
  action` — reads the card's `size` when the entry names none, because the
  prop-level `size` is already in scope and the local shadows nothing until it
  is named. `const { size: actionSize, … } = action` and
  `size={actionSize ?? size}` says which is which. Any prop whose name matches a
  per-item field is this trap waiting.
- Menu's row density is `px-2 py-1 text-xs` at `xs` and `px-2.5 py-1.5 text-xs`
  at `sm`. `"py-1.5".includes("py-1")` is true, so asserting a scale with
  `className.toContain("py-1")` passes for two different scales — a size test
  that looks strict is a tautology. Assert tokens: `className.split(" ")` and
  `toContain`/`not.toContain` against whole classes.
- Assert what the control published, not what it looked like: `Button` (:308)
  and `IconButton` (:257) both print `data-size`, so a wiring test reads
  `data-size` and does not re-derive a class string. The card's `<section>`
  deliberately gained no `data-size` — it has no size of its own, and adding one
  would advertise a fourth scale.
- Two `render()` calls in one test collide: RTL's returned `getByRole` binds to
  the document, not to `container`, so a "this render vs that render" comparison
  throws *Found multiple elements*. Query off each `container` (or `within`).
  The comparison form is worth it anyway — comparing the section's class string
  against the same card with no `size` pins `size` as not-a-second-inset-axis
  without hardcoding the padding scale's own classes.
- A default change is a decision and needs a test that says so. `md` → `sm` for
  unstyled `actions` is the only visible regression here; case one of
  `describe("Panel — size")` exists to be the record, not to discover anything.
  Grep the callers before believing the blast radius: the kit's only internal
  `PanelAction[]` producer (`knowledge/shared.tsx:131`) already names a size per
  action, so nothing inside the kit moved — but 4 docs examples did shrink.
- In the feed, the popup inherits the row's scale **only when the row named
  one**: `{ size: item.size, ...item.menu }` behind `item.size ? … : item.menu`.
  Absent means the feed says nothing about size and the menu keeps Panel's
  resting corner density. A feed that fills in its own defaults for a caller's
  object turns every default into a value the caller has to fight.

Vue drifted as a result: `vue/src/components/Panel.vue:944,:1025` still run
`:size="action.size ?? 'md'"` and a hardcoded `sm` kebab. React-only work is
fine; leaving the drift undocumented is not.

## Two scrollers, one position — only one of them may have an opinion (2026-12-14)

A Tauri-only report: wheel sideways over a wide `Table` and it goes right, then
a bit left, then jitters — while dragging the bar by hand is smooth. The React
`Table` splits header and body into two scrollers "kept aligned" by writing each
other's `scrollLeft` (`react/src/components/TableViewport.tsx`), and that "kept
aligned" was doing all the work: two writers, one number, and the header's
number is not the body's number in two separate ways. Every time the header
reported its own, the body was dragged back by the difference. Dragging looked
fine because the hand is on the bar and the eye is not on the seam.

What surprised me, in order:

- The jump was exactly 10px, which is `SCROLLAREA_LANE_PX`
  (`ScrollArea.tsx:117`) — the size of a jump tells you what disagreed. The
  body's content pays the overlay bar's lane at the trailing edge and the
  header's table never sees it, so `alignHeaderLane` (:38) pays it on the header
  as well. Its only trigger was the `ResizeObserver` on the frame and its
  ancestors — and a table whose rows arrive after the first paint grows its
  *content* without growing a capped frame, so nothing is observed and the
  header sits 10px short of the body's maximum for the life of the table. The
  lane is now re-read on the body's scroll (:416), which is also where the
  follow clamps against it.
- Chromium will not wheel-scroll an `overflow: hidden` box; WebKit — what Tauri
  renders with — will. So the bug is invisible in the browser everything is
  tested in, and faking the quirk in a probe (`overflow: auto`) still did not
  reproduce it, because the wheel handler `preventDefault()`s whatever it
  consumes and the engine never got the delta. What *did* reproduce it was
  writing `header.style.paddingRight = "0px"` from the probe — a change the
  component's observer cannot see — and the trace came back `1147 → 1137 → 1147`
  on the last stretch of the scroll. That is the report, in numbers: right, then
  left, then settle.
- The wheel's `preventDefault` used to be "only when we consumed something",
  which is precisely *nowhere*: at the ends nothing is consumed, and the delta
  went to whatever clipped box was under the pointer. A purely sideways gesture
  over a table with a sideways range is ours at the ends too (:117). A gesture
  with a vertical part in it still goes to the page, and the snap-back cleans up
  after the engine.
- The header used to be written from the body's scroll event — one dispatch
  later, a visible seam while a wheel is running. `followBody()` (:72) now runs
  right after the write, in the same handler.
- One old test was the bug written as a requirement: "keeps body scrolling
  aligned when focus scrolls a clipped header control" scrolled the header and
  asserted the body followed. The requirement was the *focus*, never the scroll,
  so the component now listens for `focusin` on the header (:150), works out
  where the control sits inside the table, and moves the body there; the header
  follows, as it does for everything else. Deleting a test is sometimes the
  second half of the fix.
- jsdom's `scrollWidth - clientWidth` is 0, and 0 has to keep meaning "no layout
  yet" rather than "cannot travel", or every header-tracking test writes 0. The
  `max > 0 ? Math.min(value, max) : value` escape hatch survives into
  `followBody` for exactly that.
- Breaking the fix and re-running, the habit that keeps paying: with the
  snap-back write and the `focusin` listener commented out, three tests fail —
  `Table.test.tsx:1049`, `:1065`, and the older "synchronizes horizontal
  scrolling", which is the one that goes through the body's scroll. Anything
  still green would have been decoration.

The Vue `Table` runs a single scroller with a sticky header, so it has no second
writer to disagree with and could not have shown this. Nothing to port — and no
reason to think the React split was free either; it just cost a bug nobody had
pointed at yet.

## An icon is one dropped file, two generators, and a colour contract written on the paths (2026-12-14)

Adding the `Timeline` icon (SVG Repo paste, 24×24, `fill="#000000"` on the root)
was the fifth-odd time through this door, so the recipe is now written down
before the next batch arrives.

The pipeline, in the order that works:

1. Write `react/src/icons/components/Timeline.tsx` by hand in the house shape —
   `forwardRef<SVGSVGElement, SVGProps<SVGSVGElement>>`, `displayName`, spread
   `{...props}` and `ref` on the root. The components directory is the single
   source of truth; nothing else about an icon is hand-edited.
2. `node scripts/generate-icon-registry.mjs` — rebuilds `react/src/icons/registry.ts`
   (imports, `IconName` union, `iconRegistry` map) by scanning the directory and
   reading each file's own `export const X`. Filenames are only where to look;
   the export name is the icon name.
3. `node scripts/generate-icons-index.mjs` — rebuilds `react/src/icons/index.ts`.
4. `npm --prefix vue run generate:icons` — one pass over the React components
   emits every Vue artifact: `vue/src/icons/components/*.ts` (same SVG via
   `innerHTML`), plus the Vue `index.ts` and `registry.ts` derived from their
   React counterparts. There is no hand-written Vue icon file to remember.
5. `npx vitest run src/icons/icons.test.ts` from `react/` — the drift guard fails
   loudly when the directory has outgrown the registry, and the attribute guards
   fail kebab-case (`fill-rule=` → `fillRule`) and `class=` in JSX positions.

The colour contract is what the paste actually threatens. Every shipped icon
paints with `currentColor` and nothing else: the root svg carries
`fill="none"`, and each paint element carries `fill="currentColor"` (or
`stroke="currentColor"` with its `strokeWidth`/`strokeLinecap`/`strokeLinejoin`
for stroke icons — `Alarm.tsx` is the exemplar). That is what makes an icon
tintable from CSS `color`, the theme, or a `text-*` utility. So on the way in:

- A hard colour literal can sit on the root, on the paths, or on both — grep
  the paste for `fill=`/`stroke=` hex values before trusting it. A root
  `fill="#000000"` (the `Timeline` paste) does not inherit, so the icon stays
  black in a dark theme; a path `fill="#1C274C"` (the `Flag` paste) looks
  themed at a glance because it is *near*-black, and never tints either. The
  rule is the same from any direction: no literals anywhere — root ends at
  `fill="none"`, every paint element ends at `currentColor`. (`Trophy` had
  both at once: root `#000000` *and* path `#231F20`.)
- Do not repair the pasted root, *replace* it. Every shipped root is exactly
  `viewBox` + `fill="none"` + `xmlns`, then `{...props}` `ref={ref}` — nothing
  else survives. Illustrator-era pastes arrive with `version`,
  `enable-background`, `xml:space="preserve"`, `xmlns:xlink` nobody uses, and
  worst an `id` (`Layer_1`) that is a *global* DOM id: two renders, duplicate
  ids, and it invites CSS/`url(#…)` collisions. Only `viewBox` carries over
  unchanged — icons legitimately differ (16, 24, 48, 64), sizing is the
  consumer's, never baked `width`/`height`.
- The trap when removing it: `fill="none"` on the root plus *no* fill on the
  paths is an invisible icon. The path must gain `fill="currentColor"` in the
  same edit that drops the literal.
- SVG Repo's carrier groups (`SVGRepo_bgCarrier`, `SVGRepo_tracerCarrier`,
  `SVGRepo_iconCarrier`) and its upload comments come out — no shipped
  component carries them, and the two carriers only re-declare stroke defaults
  that never apply to an empty group. The `InProgress` paste added a third
  class of debris: a `<style type="text/css">.st0{fill:none;}</style>` block
  plus the `<rect class="st0">` it styled — an invisible canvas-padding rect
  from the export tool. The style block goes (a class rule inside an icon is
  global-pollution bait, and `class=` itself fails the guard), and then the
  styled-only rect has no reason to exist: strip the pair together, since
  keeping the "inert" rect alone would have it inherit paint instead.
- Kebab-case is a silent dropper, not a warning: React drops `stroke-width=`
  in a JSX attribute position while logging, so the icon renders subtly wrong
  at a glance. The vitest guard checks attribute positions only — deliberately
  not inside `d="…"`, where a kebab spelling is just path data. This is not
  decoration to tidy: the `Clipboard` paste carved its checkmark out of the
  board with `fill-rule="evenodd" clip-rule="evenodd"` — kebab, so unrenamed
  React drops it and the check floods into a blob. Read every paste's
  `fill-rule` before deciding what a path is supposed to look like, and note
  the Vue emitter renames back (`fillRule` → `fill-rule=`) so both kits agree.
- The Vue generator is strict on purpose: any camelCase SVG attribute outside
  its `ATTR_RENAMES`/`KEEP_CAMEL` maps throws per-file instead of emitting a
  silently-renamed attribute. If a paste uses a new attribute spelling, that
  throw is the to-do, not the failure.

Two traps that are only visible once you know the directories disagree:

- `react/src/assets/icons/*.svg` (257 files) and `react/src/icons/components/*.tsx`
  (262) have drifted. The old `react/scripts/generate-icons.ts` regenerates from
  the assets directory **after wiping `src/icons/`** — running it deletes every
  icon pasted since the drift. Nothing in `package.json` calls it any more
  (`prebuild` runs the two `../scripts/` generators); treat it as a loaded gun.
  New icons do not need an asset file; the component is the record.
- `tsx` (the Vue generator's runner) creates an IPC pipe under `TMPDIR` and
  dies with `EROFS` in a sandbox where the cache temp dir is read-only.
  `TMPDIR=$PWD/.tmp/tsx-tmp npm --prefix vue run generate:icons` is the fix.
- Chaining the generators and the vitest guard with `&&` in one shell line
  raced another agent's `prebuild` (which reruns both React generators)
  rewriting `registry.ts` mid-read: the drift guard matched only the map tail
  (`  Name: Name,`), so a partial read reported *every* recently added icon
  missing at once. All six green seconds later against the settled file. In a
  shared tree, run the guard as its own step — and when a drift guard fails
  immediately after you generated the very file it reads, suspect the race
  before the state; `stat -c '%y %n'` on the generated file vs the test's
  start time settles it in one look.

`Timeline` came in at `viewBox="0 0 24 24"`, one compound path, root
`fill="none"`, path `fill="currentColor"` — tintable like the rest, registered
as `iconRegistry.Timeline` / `IconName "Timeline"` in both kits, all six guard
tests green. The next batch is the same five steps: drop the file, run the two
React generators, run the Vue one, run the guard.
