# Plan — Toast mobile format

Spec: `docs/superpowers/specs/2026-12-20-toast-mobile-format-design.md`
(commit 96d7a473). React only; Vue has no Toast.

## Tasks

1. **Theme constants** — `common/theme/Theme.ts`, after `getToastSizeTokens`:
   `TOAST_MOBILE_BREAKPOINT_PX = 640`, `TOAST_MOBILE_QUERY` (template from the
   constant), `TOAST_MOBILE_CONTAINER = "px-2.5 py-2"`,
   `TOAST_MOBILE_CLOSE_INSET = "-mt-1 -mr-1"`,
   `TOAST_MOBILE_SAFE_AREA_TOP/_BOTTOM` (`env(safe-area-inset-…, 0px)`), each
   with the JSDoc the spec gives.
   Verify: `npx vitest run toastGeometry themeSafelist --coverage.enabled=false`.

2. **Viewport** — `ToastViewport.tsx`: `TOAST_FORMATS`/`ToastFormat` exports,
   the `format` prop, internal `useToastViewportIsMobile` (matchMedia, SSR
   no-op), `isMobile` resolution, exported pure `deriveMobileCornerStyle`,
   mobile container style (width 100% + corner overrides, no width/minWidth/
   maxWidth), `fitContent` and the breakpoints `<style>` suppressed on the
   rung, `data-mobile`, `mobile` handed to each card.
   Verify: existing Toast suite green (desktop byte-identical).

3. **Card** — `ToastMessageCard.tsx`: `mobile?: boolean`, the three token
   swaps (container, `getSurfaceCornerClass("none")`, close inset).
   Verify: existing card cases green.

4. **Barrels** — `Toast/index.ts` + `components/index.ts`: `TOAST_FORMATS`,
   `ToastFormat`.

5. **Tests** — `Toast.test.tsx` new describe (controllable matchMedia per the
   spec list: auto-detect geometry, ignored `width`/`maxWidth`/`breakpoints`
   on the rung and honoured off it, pins beat viewport both ways, tablet =
   desktop twin, `deriveMobileCornerStyle` per position, listener cleanup);
   `toastGeometry.test.ts` mobile-rung cases (half-padding law on the mobile
   tokens, query ↔ breakpoint, `TOAST_FORMATS toBe COMPONENT_FORMATS`).
   Verify: `TMPDIR=$PWD/.tmp npx vitest run Toast toastGeometry --coverage.enabled=false`.

6. **Playground & docs** — `toastPlayground.ts` `Format` choice
   (Auto/Desktop/Tablet/Mobile, Auto default); `ToastPlayground.tsx` forwards
   the pin + hint sentence; `ToastPage.tsx` `format` PropDoc row;
   `toastSnippet.test.ts` opening gains `format: "auto"`, pin prints
   `format="mobile"`, one playground test that the pinned deck renders the
   mobile classes.
   Verify: `TMPDIR=$PWD/.tmp npx vitest run toast --coverage.enabled=false`
   from `react/` (picks up demo tests).

7. **Lint + commit** — `npm --prefix react run lint`; commit the touched files
   by explicit pathspec (code + plan; spec already committed).

## Verification notes

- jsdom may drop `env(…)` inline values; assert the corner mapping through
  `deriveMobileCornerStyle` + the exported constants, and whatever the live
  style keeps.
- The half-padding law test reuses `toastGeometry.test.ts`'s `pxOf` helper.
- Baseline tree carries unrelated dirty files (ContentHeader work) — never
  stage them.

## Addendum — first contact with a real screen (2026-12-20)

The shipped rung dressed the deck flush to the bezel and squared the cards
off; on a real preview it read as a bar of chrome, not a card. The rung
changed under the same promise — "always fits the screen" — in two ways:

- The card keeps **the kit's corner** on every rung: the `rounded-none` swap
  is gone from `ToastMessageCard`, which now always draws
  `getSurfaceCornerClass(DEFAULT_SURFACE_CORNER)`.
- The deck keeps a **gutter** at the screen's two side edges,
  `TOAST_MOBILE_GUTTER_X` = `1rem` — exactly half the desktop deck's 2rem
  inset, so the ladder reads as one gesture tightening from desktop to
  phone. It travels as the `--kt-gutter-x` custom property on the mobile
  container and lands on the cards' own `left`/`right` (+ `width: auto`) via
  a `.kit-toast[data-mobile] .kit-toast-message` rule in `styles.css`.
  Two false starts, both from a real-screen report: `0.5rem` was too slim,
  and then the gutter was applied as *container padding* — invisible,
  because stacked cards are `position: absolute` and resolve their offsets
  and percentage width against the container's **padding box**, not its
  content box. A gutter that must show has to live in the same coordinate
  space as the cards. `deriveMobileCornerStyle` is untouched — the corner
  axis still zeroes its inset and hands the safe-area the slack; only the
  sides gained the gutter. The rule's existence, content and source order
  (it must follow the `[data-position]` card rules it overrides) are guarded
  by a `styles.css` read in `Toast.test.tsx`, the house pattern for CSS
  jsdom cannot apply.

`TOAST_MOBILE_CONTAINER`, the half-padding law and the close pull are
unchanged. Tests, the playground's option label and hint, and the `format`
PropDoc row now describe the rounded, guttered contract.
