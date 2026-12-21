# Toast — the mobile format: a deck that knows the screen it is pinned to

Date: 2026-12-20 · Component: `react/src/components/Toast/` · Theme: `common/theme/Theme.ts`

Predecessors: `2026-12-15-component-format-design.md` (the ladder),
`2026-12-18-filterbar-format-design.md` (the rung-as-default mechanism),
`2026-12-02-toast-max-width-design.md` (the deck's column machinery),
`2026-08-28-toast-design.md` (the deck itself).

## The ask

A toast viewport is `position: fixed` — it belongs to the physical screen, not
to any app shell. And today's default is a 18.75rem column parked 2rem off two
edges: from a 364px viewport down, the deck is wider than the device. A phone
does not get a toast that fits; it gets a toast that hangs off the side.

The ask: **on mobile the deck always wears the full width, with almost no
padding, so it always fits on the screen.**

## Decisions (from brainstorming)

1. **Auto-detect, with `format` as the pin.** The resolution is SideMenu's
   exact line — `format === undefined ? viewportMobile : format === "mobile"`,
   from a `matchMedia` hook. A toast cannot ask the shell which device it is
   on, because it has already left the shell for `document.body`; the screen
   answers. Rejected: an explicit-only `format` prop (the kit's general rule —
   right for components inside the shell, wrong here, because a responsive web
   app would ship the overflowing deck to phones by default); a pure-CSS media
   query (the column width is an *inline* style — the stylesheet would need
   `!important`, the same war `breakpoints` already pays for, and the cards'
   padding is Tailwind classes from the theme table, which no media query can
   reach).
2. **The line is 640px** — `Modal`'s `responsiveBreakpoint` default, the kit's
   existing "phone shape" number. Rejected: `SIDEBAR_MOBILE_QUERY`'s 1023px
   (portrait tablets have room for the corner deck — mobile dressing for a
   screen that does not need it) and an overflow-only line near 400px (a
   375px phone then fits a 364px deck with 11px to spare, which is not a
   toast, it is a squeeze).
3. **Edge-to-edge and square.** The column is 100% of the viewport, the corner
   insets go to 0 — a card pinned top-right *is* the top bar. Card padding
   drops to one tight rung at every `size` (`px-2.5 py-2`), and the corner
   radius goes square, because a radius at the physical screen edge just shows
   background in the notch. The hairline border and shadow stay. Rejected: a
   0.5rem inset sliver with a soft corner (reads iOS; "almost no padding"
   became "a bit less than the sliver"); exempting `center` from the square
   corner (one rung, one rule — exceptions are what rung tables exist to
   prevent).
4. **On the mobile rung, mobile always wins.** `width`, `maxWidth` and
   `breakpoints` are ignored and documented as ignored. "Always fits the
   screen" is a promise, not a default; a caller-passed `18.75rem` would
   break it on a 320px device. This is the one place the rung does *not*
   merely move a default (FilterBar's mechanism), and says so on the prop.
   `size` keeps speaking — it is the type scale, not the column.
5. **The rung lives on the viewport, not the message.** `useToast().show()`
   callers never think about the format; the corner owns it, like it owns
   `position`. Rejected: cards self-detecting (N listeners for one fact, and
   the stylesheet fighting the container's inline width); a baked-in
   `breakpoints` preset (reaches the column width only — not card padding,
   corners or insets, so it fixes the overflow without delivering the toast).
6. **No `responsive` boolean.** Pinning `format="desktop"` already opts out
   of auto-detection in both directions; a second lever would be redundant.
   (SideMenu needs its `responsive` because mobile there also means
   drawer semantics; here format *is* the whole state.)
7. **React only** — Vue has no Toast to make compatible.

## Public API

```ts
// react/src/components/Toast/ToastViewport.tsx
import { COMPONENT_FORMATS, type ComponentFormat } from "../../theme/Theme";
export const TOAST_FORMATS = COMPONENT_FORMATS;
export type ToastFormat = ComponentFormat;

interface ToastViewportProps {
  /**
   * The view the deck draws. Omitted = auto-detected from the physical
   * viewport: at or below 640px the deck wears the mobile rung. `mobile`:
   * the column is 100% of the viewport, the corner insets go to 0 (bottom
   * corners sit above the home bar via `env(safe-area-inset-bottom)`), and
   * every card wears the tight mobile padding and a square corner —
   * `width`, `maxWidth` and `breakpoints` are ignored on this rung, because
   * full width is absolute. `tablet` draws exactly the `desktop` deck.
   * Pin the prop to override the viewport in either direction.
   */
  format?: ToastFormat;
}
```

`TOAST_FORMATS` / `ToastFormat` join the barrel beside the other `TOAST_*`
names; the ladder itself is never forked (`COMPONENT_FORMATS` identity is
asserted in a test, the `StatCard` precedent).

## Theme additions (`common/theme/Theme.ts`, beside the toast block)

```ts
export const TOAST_MOBILE_BREAKPOINT_PX = 640;
export const TOAST_MOBILE_QUERY = `(max-width: ${TOAST_MOBILE_BREAKPOINT_PX}px)`;
/** One tight padding rung for every card size (the mobile view's "almost no padding"). */
export const TOAST_MOBILE_CONTAINER = "px-2.5 py-2";
/** Half the mobile padding per axis, never more — the geometry test's own law. */
export const TOAST_MOBILE_CLOSE_INSET = "-mt-1 -mr-1";
/** Bottom corners clear the home bar; top corners the notch. */
export const TOAST_MOBILE_SAFE_AREA_TOP = "env(safe-area-inset-top, 0px)";
export const TOAST_MOBILE_SAFE_AREA_BOTTOM = "env(safe-area-inset-bottom, 0px)";
```

The close-inset constant is not decoration: `toastGeometry.test.ts` demands
every pull stay within half the card's own padding, and the per-size
`closeInset` (up to `-mt-2`) breaks that law against 8px of vertical padding.
The mobile rung needs its own inset, and the test walks it. The corner is
existing vocabulary — `getSurfaceCornerClass("none")` — not a hand-rolled
literal.

## The viewport

- One internal `matchMedia` hook, modeled on `useSidebarIsMobile`: lazy init
  from `mql.matches`, subscribe on mount, resync on mount (the
  SideMenu-tested sequence), no-op without `window.matchMedia` — SSR and
  jsdom answer "not mobile". One subscription per viewport.
- `const isMobile = format === undefined ? viewportMobile : format === "mobile"`.
- When mobile, the container's inline style carries `{ width: "100%", …corner }`,
  with the corner offsets from an exported pure helper —
  `deriveMobileCornerStyle(position)` — so the mapping is testable without a
  viewport:

  | position | inline overrides |
  | --- | --- |
  | `top-left` | `top: safe-area`, `left: 0` |
  | `top-right` | `top: safe-area`, `right: 0` |
  | `top-center` | `top: safe-area` (CSS centers the now-full-width band) |
  | `bottom-left` | `bottom: safe-area`, `left: 0` |
  | `bottom-right` | `bottom: safe-area`, `right: 0` |
  | `bottom-center` | `bottom: safe-area` |
  | `center` | none — CSS centering already holds, `width: 100%` makes the band |

  Inline beats the stylesheet's 2rem corner insets; the `breakpoints` `<style>`
  is not emitted at all on the mobile rung; `fitContent` is off (the column is
  100%, there is nothing to measure — the card still reports heights, which is
  what the deck's offsets and clamp need).
- The container stamps `data-mobile`; the rung never reaches `styles.css` —
  everything that must beat inline or table stakes arrives through React.
- `mobile` is handed to every `ToastMessageCard`.

## The card

One new prop, `mobile?: boolean` (default `false`). It swaps exactly three
tokens and nothing else:

| token | desktop | mobile |
| --- | --- | --- |
| container padding | `size.container` (per `size`) | `TOAST_MOBILE_CONTAINER` |
| corner | `getSurfaceCornerClass(DEFAULT_SURFACE_CORNER)` | `getSurfaceCornerClass("none")` |
| close inset | `size.closeInset` | `TOAST_MOBILE_CLOSE_INSET` |

Deck attributes, collapsed scaling, the 5% peek, swipe-to-dismiss, glass and
specular chrome, actions, pause/resume timers — untouched. `mobile={false}`
renders byte-identical to today: the twin test holds.

## What the seven positions become

Every edge position becomes the full-width top or bottom bar it half-was;
`center` is a full-width band across the middle. The stacked deck still
stacks — a back card is 5% narrower than full width, which is what the peek
strips always were. Swipe-to-dismiss is already the phone's dismissal gesture.

## Tablet rung

Draws the desktop deck exactly — that is the rung's claim, and its test
asserts it as class-list equality against the unpinned render rather than
trusting the table (the FilterBar precedent).

## Tests

- `Toast.test.tsx`, new `describe` with a controllable `matchMedia` (the
  SideMenu.test pattern):
  - auto-detect: matches → full-width geometry — inline `width: 100%`,
    corner overrides, `data-mobile`, cards carry `TOAST_MOBILE_CONTAINER`
    classes and `rounded-none`, close carries the mobile inset;
  - `width`, `maxWidth` and `breakpoints` are ignored on the rung (no column
    style, no scoped `<style>`), while a non-mobile viewport still honours all
    three (the guard that the ignores are the rung's, not a regression);
  - pins beat the viewport in both directions (`format="mobile"` with
    matches false; `format="desktop"` with matches true);
  - `tablet` = `desktop` by class-list equality;
  - corner mapping asserted against the exported `deriveMobileCornerStyle`
    (pure, every position) and the safe-area constants;
  - `matchMedia` listener removed on unmount;
  - the unpinned desktop render is byte-identical to today (class lists and
    inline styles against the explicit-desktop twin).
- `toastGeometry.test.ts` (the theme family): the mobile container/pull
  satisfies the half-padding law (4 ≤ 8/2 and 4 ≤ 10/2); the query string
  matches the breakpoint constant; `TOAST_FORMATS` is `COMPONENT_FORMATS` by
  identity.
- `themeSafelist.test.ts` needs no change: `px-2.5 py-2 rounded-none` are
  static classes scanned from source; the safelist owns only tone-bearing
  template-literal classes.

## Playground & docs

- `toastPlayground.ts`: a `Format` choice (`Auto`/`Desktop`/`Tablet`/`Mobile`,
  `Auto` = default = the viewport decides) in the viewport set. `Auto` prints
  nothing; a pin prints `format="mobile"` etc.
- `ToastPlayground.tsx`: forwards the pin (`Auto` → `undefined`), and the hint
  says what the mobile rung does — full width, square, tight — so the rung is
  explainable without opening this spec.
- `ToastPage.tsx`: a `format` row in `TOAST_VIEWPORT_PROPS` saying the same
  per-rung contract the prop's JSDoc says (the snippet test enforces that
  every printed name has a row).
- `toastSnippet.test.ts`: the opening state gains `format: "auto"`; a pin
  prints `format="mobile"` on the viewport tag and nothing at the default.

## Not doing

- Vue (no Toast to dress).
- A `responsive` opt-out prop (decision 6).
- Per-message formats (the corner owns the rung — decision 5).
- Deck or swipe mechanics changes.
- Safe-area padding *inside* the card: the bottom pin already lifts the whole
  deck above the home bar.
