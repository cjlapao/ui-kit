# Tooltips stop getting stuck — a global dismissal net for both kits

Every control attaches its tip through one path per kit — `TooltipWrapper.tsx`
(React) and `TooltipWrapper.vue` (Vue) — and that path dismisses on exactly
four events: `mouseenter`, `mouseleave`, `focus`, `blur`. Dismissal therefore
dies the moment the browser stops delivering them, which is exactly what
happens when a window loses focus: an alt-tab while the pointer sits on a
button delivers no `mouseleave` (the inactive window gets no mouse events) and
no `blur` (the trigger remains the focused element — only the *window*
blurs), and the tip sits stuck over whatever you navigated to. The same lost-
leave class strands a tip when a click disables or swaps the trigger, when a
press drags out and releases elsewhere, and on touch where the synthetic
leave after a tap is unreliable. There is no Escape path at all. The net
around all of it is what this spec adds.

Both kits, same semantics. The Vue wrapper is also missing the React-only
`data-menu-open` guard (a tip anchored to a trigger whose Menu just opened
sits on top of the popup rows) — this change ports it across while it is in
the file.

## Behavior contract

**Two open-reasons replace the single boolean.** `hover` and `focus` are
tracked independently; the tip shows (after `delay`) while either holds and
stays while either holds. Today a `mouseleave` kills a tooltip that keyboard
focus legitimately owns — fixed as a side effect.

Trigger-side (both kits):

| Event | Behavior |
| --- | --- |
| `mouseenter` | open-reason `hover` → arm the delay timer, unless a touch press happened <700 ms ago |
| `mouseleave` | clear `hover` only |
| `focus` | open-reason `focus` → arm timer, unless a mouse/touch press happened <500 ms ago (a click must not re-open the tip it just dismissed) |
| `blur` | clear `focus` only |
| `pointerdown` on the trigger | records press time + `pointerType` (the two guards above read it) |

Touch never opens a tip (the Radix policy): a tap's synthetic `mouseenter` is
swallowed by the 700 ms touch guard, and the `pointerdown` net below catches
anything that got through.

**The dismissal net** — window/document listeners, active while the tip is
pending (timer armed) or visible; `dismiss` clears the timer and the tip
with no hide-delay:

| Trigger | Dismiss reason | Scope |
| --- | --- | --- |
| `window` `blur` — alt-tab, app switch, another window clicked | `window-blur` | full |
| `visibilitychange` with `document.hidden` — tab switch, minimize | `hidden` | full |
| `Escape` keydown, capture on document | `escape` | full |
| `pointerdown` anywhere, capture — on the trigger, elsewhere, a tap | `pointerdown` | full |
| pointer moves outside the anchor's **live** rect (+4 px slop) while hover-opened | `pointer-moved-away` | `hover` reason only — a focus-opened tip keeps showing |
| anchor `!isConnected` during a move | `anchor-gone` | full |
| anchor `[disabled]` / `[aria-disabled="true"]` (self or descendant) during a move | `anchor-disabled` | full |

The move guard is consulted at event time, so a tip that opened by focus and
is later also hovered starts enforcing it; a focus-only tip ignores it
(the pointer is legitimately elsewhere). The net applies during the pending
delay too, so alt-tabbing mid-wait cancels the tip instead of letting it
bloom after you have left.

Preserved, untouched: show-delay semantics, child handler chaining, the
`disabled` prop, `aria-describedby`/`role`, placement, variants, portals. The
`data-menu-open` guard (React, plus the timer-fire re-checks of `disabled`
and the marker) is ported to Vue.

## Architecture

**New unit: `common/tooltip/dismissal.ts`** — framework-agnostic, directly
tested (the `placement.ts` pattern). Owns the global listeners and nothing
else:

```ts
type TooltipDismissReason =
  | "window-blur" | "hidden" | "escape" | "pointerdown"
  | "pointer-moved-away" | "anchor-gone" | "anchor-disabled";

createTooltipDismissal({
  getAnchor: () => Element | null,   // live anchor for rect / connected / disabled
  isPointerOwned: () => boolean,     // consulted at event time for the move guard
  onDismiss: (reason: TooltipDismissReason) => void,
  slop?: number,                     // default 4 px
}): { attach(): void; detach(): void };   // idempotent, SSR-safe no-ops
```

Listeners are `{ capture: true, passive: true }`, never `preventDefault` —
the net cancels the tip, it never eats the user's click. Where `PointerEvent`
is unsupported the module falls back to `mousemove`/`mousedown`; a missing
`pointerType` is treated as `"mouse"`.

**New unit: `common/tooltip/surface.ts`** — the `anchorsOpenSurface`
`[data-menu-open]` predicate, imported by both wrappers so the React and Vue
menu guards read the identical rule.

**Both `TooltipWrapper`s** keep ownership of timers, portals, placement and
reason flags, and drive one `TooltipDismissal`: attach while
pending-or-reasoned, detach when neither, always detach on unmount. `reason
→ scope` mapping lives in the wrapper (`pointer-moved-away` clears only
`hover`).

**Stale-rect fix** in the same path: `measure()` re-reads the anchor's rect
while it `isConnected` (falling back to the show-time snapshot otherwise),
so the existing scroll/resize re-place actually tracks the trigger instead of
recomputing from a frozen rect.

No public API changes in either kit.

## Testing

- `react/src/components/tooltipDismissal.test.ts` (new; jsdom — the
  `tooltipPlacement.test.ts` convention for testing `common/`): each reason
  fires `onDismiss`; guard skipped when focus-owned; anchor-gone/disabled
  checked regardless of ownership; touch moves ignored; detach truly
  detaches; attach idempotent; slop boundary.
- `react/src/components/Tooltip.test.tsx`: alt-tab repro (window blur
  dismisses a visible tip), tab-hidden, Escape, click-anywhere dismiss, tap
  shows nothing, click does not re-open, focus+hover independence, scroll
  re-places from the live rect. Existing hover/focus/disabled/aria/variant
  tests must keep passing unchanged.
- `vue/src/components/Tooltip.test.ts`: same scenarios mirrored.
- `vue/src/components/Button.tooltip.test.ts`: menu parity — a visible tip
  hides when `data-menu-open` appears on the trigger; a tip pending while the
  menu opens never lands.
