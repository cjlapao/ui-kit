# WorkflowTracker `autoProgressTone` — design

Date: 2026-12-07
Components: `react/src/components/WorkflowTracker/`

## Problem

Both of the tracker's completion readouts — the expanded `Progress` bar and the
collapsed `%` pill — take their hue from `palette.accent`, which is the same
hue as `done` / `in_progress` / `running`. A run that is 40% along and a run
that is finished are painted identically: nothing about the completion readout
changes when the workflow actually ends. The only way to separate the two today
is to re-tint the whole accent, which also moves the nodes, the running spinner,
the running-row wash, the selection marker, the `Show more` links, the
quick-action tint and the LIVE dot.

The composite's own `accentColor` stays exactly as it is — one knob, unchanged
default (`"blue"`). This feature adds a *behaviour* to the completion readout,
not a new colour knob.

## Feature — `autoProgressTone`

```ts
/**
 * Paint the completion readout in the kit's success green once every step is
 * done — the expanded bar and the collapsed `%` pill together. Off, both
 * follow `accentColor` at every stage.
 * @default true
 */
autoProgressTone?: boolean;
```

- Declared on `WorkflowTrackerStyleProps` (`chrome.ts`), the shared styling
  contract every part already reads, and mirrored on `WorkflowTrackerProps`
  (`types.ts`, which re-declares the style props rather than extending them).
  Declaring it there — not on the composite alone — is what makes
  `<WorkflowTrackerRail collapsible />` used standalone behave identically to
  the same rail inside `<WorkflowTracker>`.
- It drives exactly two things: the `color` of the expanded `<Progress>` and the
  four tint classes of the collapsed `%` pill. Nothing else reads it — no node,
  connector, spinner, marker, row wash or button changes.

### The hue

`emerald`, as a named constant rather than a magic string at the call site:

```ts
/** The hue a finished run wears, matching `DotStepper`/`CondensedStepper`'s `doneColor`. */
export const PROGRESS_COMPLETE_TONE: TrueColor = "emerald";
```

The kit's two step components already default `doneColor = "emerald"`, so a
finished tracker agrees with the stepper sitting beside it. No new safelist
shapes: `bg-{COLOR}-{100,500,900}`, `text-{COLOR}-{200,700}` and their dark
twins are already enumerated for all 21 tones by `scripts/generate-safelist.mjs`
— only a new *value* of shapes already generated.

### The rule

One pure helper beside the tracker's other derivations, so the two readouts can
never disagree mid-collapse and the rule is unit-testable without a render:

```ts
export const getProgressTone = (
  progress: number,
  accent: TrueColor,
  autoTone = true,
): TrueColor => (autoTone && progress >= 100 ? PROGRESS_COMPLETE_TONE : accent);
```

`WorkflowTimeline` already receives both `progress` and `palette`, so it calls
the helper once and hands the result to the bar and the pill. No plumbing into
`WorkflowPalette`: `useWorkflowChrome` does not know the progress number, and
passing `steps` into the chrome hook would make presentation derivation depend
on data. Teaching `Progress` itself about completion was rejected for the same
reason — it would leak workflow semantics into a generic control the rest of the
kit uses.

### Two deliberate edges

1. **Strictly `>= 100`, and `skipped` is not `done`.** `computeProgress` counts
   `done` over the total, so a run with one skipped step tops out at 86% and
   stays the accent hue. The colour must agree with the number printed beside
   it: a bar that reads 86% and turns green is lying about finishing. A finished
   run that wants the green marks its waived steps `done`, or turns the feature
   off.
2. **The expanded header's `100%` readout stays neutral**
   (`text-neutral-900 dark:text-white`). The bar carries the green. In the
   collapsed state the pill *is* the number, so there it carries the hue by
   nature.

`loading` and the empty state hide the whole header, and `computeProgress([])`
is `0`, so neither can ever paint green.

## Tests

- `derive` unit: 100 + on → `emerald`; 99 → accent; 100 + off → accent; the
  helper's default argument is on.
- Rail render: a fully-done run paints `emerald` and not the accent on the
  `Progress` bar; the same run collapsed paints the pill's four
  `bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-200`
  classes; `autoProgressTone={false}` keeps the accent at 100%; an unfinished
  run (`99%`) stays accent with the feature on.
- The standalone rail carries the same rule (`WorkflowTrackerParts.test.tsx`):
  with `accentColor="violet"` a finished run's pill goes emerald, the opt-out
  keeps it violet, and a `done` + `skipped` run sits at `aria-valuenow="50"`
  with no emerald anywhere.
- The green must not leak: the finished run still renders an accent
  `bg-blue-500` node, which is the assertion that keeps the boundary at the
  readout.

## Docs

Prop-table row beside `accentColor` in the tracker's demo fixture, saying what
the prop covers, what it leaves alone, and why a `skipped` step keeps the bar
on the accent.

The playground needs a run that *can* reach 100% before a knob is honest — no
existing preset finishes, so a toggle there would provably do nothing. Hence:

- A sixth preset, `complete`: a closed vendor onboarding, every step `done`,
  the questionnaire's sub-steps all accepted, the active step's details card
  saying the run closed inside target. It documents the finished state, which
  nothing on the page did before.
- The `autoProgressTone` toggle lives in the palette group and is gated
  `when: preset === "complete"`, so it appears only where flipping it moves
  something — the same rule `cardTone` follows when no variant paints a ground.
- The `accentColor` control now reads "The hue for steps moving and the bar
  until every step is done", and the palette group lost its count from the
  title: both were true only while the bar never left the accent.
- The snippet printer treats the prop as a default to suppress: unchecking the
  toggle prints `autoProgressTone={false}`, checking it prints nothing.

## Docs

Prop-table row beside `accentColor` in the tracker's demo fixture, and a
playground toggle, so the flip is visible in the preview rather than only in
the `.d.ts`.
