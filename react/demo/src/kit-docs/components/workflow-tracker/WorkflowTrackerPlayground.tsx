/* ──────────────────────────────────────────────────────────────────────────────────
 * The Workflow Tracker stage: what the preview mounts, what it says about itself, and
 * the app chrome the layout props exist to fight with.
 *
 * The numbers in the captions are read out of the rendered DOM, and the same numbers
 * come from `factsOf` in the tests, so a claim here is checked rather than asserted.
 * The report spans sit outside the watched subtree: an observer that watches its own
 * output re-triggers itself forever.
 * ────────────────────────────────────────────────────────────────────────────── */

import { useEffect, useRef, useState } from "react";
import { WorkflowTracker } from "@cjlapao/ui-kit";
import type { WorkflowData } from "@cjlapao/ui-kit";
import {
  Playground,
  usePlayground,
  type PlaygroundPreviewProps,
  type PlaygroundState,
} from "../../shared/playground";
import {
  CAPTION_ATTR,
  DETAILS,
  DETAILS_REPORT,
  LAST_REPORT,
  RAIL_REPORT,
  REPORT_ATTR,
  ROLLUPS_REPORT,
  ROOT_ATTR,
  STEP_REPORT,
  STAGE_CLASS,
  SUBSTEPS_REPORT,
  factsOf,
  openedStepIdOf,
  subStepCountOf,
  titleIcon,
  workflowOf,
  type WorkflowId,
} from "./workflowTrackerFixture";
import {
  previewPropsOf,
  workflowCode,
  workflowConfig,
} from "./workflowTrackerPlayground";

const plural = (count: number, one: string, many?: string): string =>
  `${count} ${count === 1 ? one : (many ?? `${one}s`)}`;

const quote = (value: string): string => `“${value}”`;

/** What the stage can see of the tracker, counted from the DOM it rendered. */
interface Seen {
  steps: number;
  current: number;
  locked: number;
  pct: number;
  nested: number;
  tail: string;
  table: number;
  actions: number;
  groups: number;
  cards: number;
  legend: number;
  details: boolean;
  skeleton: boolean;
  busy: boolean;
  node: number;
}

const EMPTY_SEEN: Seen = {
  steps: 0,
  current: 0,
  locked: 0,
  pct: -1,
  nested: 0,
  tail: "",
  table: 0,
  actions: 0,
  groups: 0,
  cards: 0,
  legend: 0,
  details: false,
  skeleton: false,
  busy: false,
  node: 0,
};

const countIn = (root: HTMLElement | null, selector: string): number =>
  root === null ? 0 : root.querySelectorAll(selector).length;

const readSeen = (root: HTMLElement | null, loading: boolean): Seen => {
  if (root === null) return EMPTY_SEEN;
  const bar = root.querySelector('[role="progressbar"][aria-valuenow]');
  const tail = root.querySelector('[data-slot="workflow-substeps-scroll-loading"]');
  const error = root.querySelector('[data-slot="workflow-substeps-scroll-error"]');
  /* Where no IntersectionObserver exists — jsdom, and any test runner that does not
   * implement one — the infinite-scroll watch hands the reader a counting button
   * instead, so the tail is worth looking for in both shapes. */
  const more = Array.from(root.querySelectorAll("button")).find((node) =>
    (node.textContent ?? "").trim().startsWith("Show "),
  );
  const active = root.querySelector('ol > li[aria-current="step"]');
  return {
    steps: countIn(root, "ol > li"),
    current: active === null ? 0 : 1,
    locked: countIn(root, "ol > li[data-disabled]"),
    pct: bar === null ? -1 : Number(bar.getAttribute("aria-valuenow") ?? "-1"),
    nested: countIn(root, 'ul[class*="space-y-2.5"] > li'),
    tail:
      error !== null
        ? "the retry link is up"
        : tail !== null
          ? "a page is coming in"
          : more !== undefined
            ? `a “${(more.textContent ?? "").trim()}” button waits at the fold`
            : "",
    table: countIn(root, 'ul[class*="divide-y"] > li'),
    actions: countIn(root, '[role="group"] button'),
    groups: countIn(root, '[role="group"]'),
    cards: countIn(root, "section"),
    legend: countIn(root, 'ul[class*="gap-x-4"] > li'),
    details: root.querySelector('[role="region"]') !== null,
    skeleton: loading || countIn(root, '[class*="animate-pulse"]') > 0,
    busy: root.querySelector('[aria-busy="true"]') !== null,
    node: countIn(root, "[data-workflow-status-node]"),
  };
};

const Stage = ({ state }: PlaygroundPreviewProps) => {
  const props = previewPropsOf(state);
  const preset = props.preset;
  const facts = factsOf(preset);
  const loading = state.loading === true;
  const chrome =
    state.fillHeight === true && String(state.fillHeightOffset ?? "") !== ""
      ? String(state.fillHeightOffset)
      : "";

  // The parent owns the selection, exactly as the page's own examples do: the tracker
  // never holds one. Clicking a row stores the id and hands it back through `data`.
  const [chosen, setChosen] = useState<string | undefined>(undefined);
  const [last, setLast] = useState<string>("");

  const activeStepId = chosen ?? props.activeStepId;
  const workflow: WorkflowData = {
    ...workflowOf(preset),
    live: props.live,
    ...(props.icon ? { icon: titleIcon(props.accent) } : {}),
    ...(activeStepId === undefined ? {} : { activeStepId }),
  };

  // The card opens on the step the component itself would pick, not simply the first:
  // naming a different one here would count the wrong step's sub-steps.
  const activeId = activeStepId ?? openedStepIdOf(preset);
  const detailsWords = DETAILS[`${preset}:${activeId ?? ""}`];
  const activeTotal = subStepCountOf(preset, activeId);

  const rootRef = useRef<HTMLDivElement>(null);
  const captionRef = useRef<HTMLParagraphElement>(null);
  const railRef = useRef<HTMLSpanElement>(null);
  const stepRef = useRef<HTMLSpanElement>(null);
  const subStepsRef = useRef<HTMLSpanElement>(null);
  const detailsRef = useRef<HTMLSpanElement>(null);
  const rollupsRef = useRef<HTMLSpanElement>(null);
  const lastRef = useRef<HTMLSpanElement>(null);

  const writeBack = (): void => {
    const root = rootRef.current;
    const seen = readSeen(root, loading);

    if (railRef.current) {
      railRef.current.textContent = loading
        ? `loading: ${plural(Number(state.loadingRows ?? 6), "skeleton row", "skeleton rows")} in the rail and the composite is aria-busy`
        : `${plural(seen.steps, "step")} in the rail · ${
            seen.pct < 0 ? "no progress bar drawn" : `${seen.pct}% done`
          } · ${plural(seen.locked, "locked stage")} · ${plural(seen.node, "status glyph")}`;
    }

    if (stepRef.current) {
      stepRef.current.textContent = loading
        ? "the step card is a skeleton while the workflow loads"
        : seen.steps === 0
          ? "no step to open, so the card holds its own placeholder"
          : `the card's table lists ${plural(seen.table, "sub-step row")}, ${
              seen.groups === 0
                ? "no quick-action group is drawn"
                : `${plural(seen.actions, "quick action")} in ${plural(seen.groups, "group")}`
            }`;
    }

    if (subStepsRef.current) {
      const cap = Number(state.subStepCap ?? 0);
      subStepsRef.current.textContent =
        seen.nested === 0
          ? "the active step has no sub-steps, so the rail draws no nested box at all"
          : `${plural(seen.nested, "sub-step")} in the rail's box${
              cap > 0 && seen.nested < activeTotal
                ? ` — ${activeTotal - seen.nested} of this step's ${activeTotal} folded away, ${
                    seen.tail === "" ? "no tail button in sight" : seen.tail
                  }`
                : ""
            }`;
    }

    if (detailsRef.current) {
      detailsRef.current.textContent = seen.details
        ? `the details card is drawn, framed and scrollable, holding ${quote(
            detailsWords ?? "the active step's own prose",
          )}`
        : "no details card: the active step has nothing attached, or the workflow is loading";
    }

    if (rollupsRef.current) {
      rollupsRef.current.textContent = loading
        ? "no roll-ups while loading — they would only have to be redrawn a moment later"
        : `${plural(seen.cards, "card")} on the page · ${
            facts.flagged + facts.skipped === 0
              ? "nothing flagged and nothing skipped, so neither roll-up is drawn"
              : `${plural(facts.flagged, "step")} flagged and ${plural(
                  facts.skipped,
                  "step",
                )} skipped`
          } · ${plural(seen.legend, "legend row")}`;
    }

    if (lastRef.current) {
      lastRef.current.textContent = last;
    }

    if (captionRef.current) {
      const cap = Number(state.subStepCap ?? 0);
      if (loading) {
        captionRef.current.textContent =
          "Nothing has arrived, so nothing pretends to be data: the header, the rail and the step card are each a skeleton of their own, the rail one carrying the row count it was given, and the composite publishes aria-busy while it waits.";
      } else if (seen.steps === 0) {
        captionRef.current.textContent =
          "A workflow with no steps still has to explain itself: the rail holds the kit's own placeholder, the step card holds its separate one, and the legend has nothing left to name.";
      } else if (cap > 0 && seen.nested < activeTotal) {
        captionRef.current.textContent =
          String(state.subStepLoadMode ?? "scroll") === "button"
            ? `The rail's box stops at ${plural(
                cap,
                "sub-step",
              )} and the rest wait behind a button that counts what a click will add. The step card's table is never capped — the rail is the one running out of room.`
            : `The rail's box stops at ${plural(
                cap,
                "sub-step",
              )} and keeps that height; the rows past it come in as the reader nears the bottom, so the rail never grows taller to announce them.`;
      } else if (props.handlers.step === false) {
        captionRef.current.textContent =
          "With no select handler the rail draws its steps as plain elements: no button, no tab stop, and the active step is whichever the data named. The rows describe the pipeline rather than being a way through it.";
      } else if (props.handlers.action === false && facts.withActions > 0) {
        captionRef.current.textContent =
          "Those steps carry gate actions and not one of them is drawn. An action is only ever a button once the page says what pressing it does, which is what keeps a read-only view from offering a dead control.";
      } else if (props.customStatuses === undefined && facts.custom > 0) {
        captionRef.current.textContent =
          "One step is shipping — a status the kit has never heard of. With nothing registered under that name it normalises to not started: grey, counted in the remaining tally, and absent from the legend.";
      } else if (chrome !== "") {
        captionRef.current.textContent =
          "The strip above is the app chrome the tracker was told to expect: fillHeight hands the grid the viewport minus exactly that height, and each column scrolls inside its own card instead of growing the page.";
      } else {
        captionRef.current.textContent = `${plural(
          seen.steps,
          "step",
        )} down the rail, ${
          seen.pct < 0 ? "no percentage yet" : `the rail reporting ${seen.pct}%`
        }, with the flagged and skipped stages rolled up into their own cards below. ${plural(
          seen.legend,
          "legend row",
        )} name the statuses on show — ${plural(
          seen.node,
          "status glyph",
        )} of them drawn the same way as the rail's own.`;
      }
    }
  };

  /* The observer lives for the life of the stage, so it has to reach the *current*
   * write-back rather than the first render's — a stale one pastes yesterday's counts
   * over today's the moment the data changes. */
  const write = useRef(writeBack);
  write.current = writeBack;

  useEffect(() => {
    writeBack();
  });
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const observer = new MutationObserver(() => write.current());
    observer.observe(root, {
      attributes: true,
      attributeFilter: ["class", "style", "aria-valuenow", "aria-current", "data-disabled"],
      childList: true,
      subtree: true,
      characterData: true,
    });
    return () => observer.disconnect();
  }, []);

  return (
    <div className="flex flex-col gap-3" data-stage={STAGE_CLASS}>
      <p
        className="text-xs leading-relaxed text-neutral-500 dark:text-neutral-400"
        ref={captionRef}
        {...{ [CAPTION_ATTR]: "" }}
      />
      {/* The page the tracker is dropped into, chrome and all: `maxWidth` keeps it off
          the gutters, `fillHeight` and `fillHeightOffset` only mean something against a
          viewport that already has something above it. */}
      <div
        className="w-full overflow-hidden bg-gradient-to-br from-indigo-100 via-neutral-50 to-rose-100 p-4 dark:from-slate-900 dark:via-neutral-950 dark:to-indigo-950"
        data-workflow-frame=""
      >
        {chrome === "" ? null : (
          <div
            className="mb-3 flex items-center justify-between rounded-md border border-neutral-200 bg-white/70 px-4 text-[11px] font-semibold uppercase tracking-wide text-neutral-500 dark:border-neutral-800 dark:bg-neutral-900/70 dark:text-neutral-400"
            style={{ height: chrome }}
            data-workflow-chrome=""
          >
            <span>Acme Console</span>
            <span className="flex items-center gap-2" aria-hidden="true">
              <span className="h-3 w-16 rounded bg-neutral-200 dark:bg-neutral-700" />
              <span className="h-3 w-10 rounded bg-neutral-200 dark:bg-neutral-700" />
            </span>
          </div>
        )}
        <div ref={rootRef} {...{ [ROOT_ATTR]: "" }}>
          <WorkflowTracker
            data={workflow}
            {...props.plain}
            customStatuses={props.customStatuses}
            labels={props.labels}
            onStepSelect={
              props.handlers.step
                ? (stepId: string) => {
                    setChosen(stepId);
                    setLast(`step ${quote(stepId)} is now the active step`);
                  }
                : undefined
            }
            onSubStepSelect={
              props.handlers.subStep
                ? (stepId: string, subStepId: string) => {
                    setLast(
                      `sub-step ${quote(subStepId)} of step ${quote(stepId)}`,
                    );
                  }
                : undefined
            }
            onStepAction={
              props.handlers.action
                ? (stepId: string, actionId: string) => {
                    setLast(`action ${quote(actionId)} on step ${quote(stepId)}`);
                  }
                : undefined
            }
          />
        </div>
      </div>
      <span hidden ref={railRef} {...{ [REPORT_ATTR]: RAIL_REPORT }} />
      <span hidden ref={stepRef} {...{ [REPORT_ATTR]: STEP_REPORT }} />
      <span hidden ref={subStepsRef} {...{ [REPORT_ATTR]: SUBSTEPS_REPORT }} />
      <span hidden ref={detailsRef} {...{ [REPORT_ATTR]: DETAILS_REPORT }} />
      <span hidden ref={rollupsRef} {...{ [REPORT_ATTR]: ROLLUPS_REPORT }} />
      <span hidden ref={lastRef} {...{ [REPORT_ATTR]: LAST_REPORT }} />
      <p className="text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
        Progress, the four tallies, the sub-step counters and both roll-ups are derived
        from the steps the moment they arrive, so there is nothing here to keep in sync.
        The only state is the one the page takes back: which step is active, and what a
        click should do about it.
      </p>
    </div>
  );
};

/* A new workflow is a new stage: the nested box keeps its own revealed-tail state, and
 * so does the selection the page took back — carrying either across presets would show
 * the wrong step's sub-steps under a row that is no longer there. */
const Keyed = (props: PlaygroundPreviewProps) => (
  <Stage
    key={[
      props.state.workflow,
      props.state.activeStep,
      props.state.subStepCap,
      props.state.subStepOrder,
      props.state.subStepLoadMode,
      props.state.copyLanguage,
    ].join(":")}
    {...props}
  />
);

/** What the controls column says about the state the reader is looking at. */
const hintFor = (state: PlaygroundState): string => {
  const preset = String(state.workflow ?? "onboarding") as WorkflowId;
  const facts = factsOf(preset);
  if (state.loading === true)
    return "Loading is not a dimmed card: the header, the rail and the step card each swap for a skeleton shaped like themselves, the details card and the roll-ups step out entirely, and aria-busy tells a screen reader the region is about to change.";
  if (facts.steps === 0)
    return "An empty workflow is a real state, not a crash: the rail shows its placeholder, the step card shows its own, and both lines are labels you can rewrite. Reach past them with emptyState for a placeholder of your own.";
  if (Number(state.subStepCap ?? 0) > 0)
    return "The cap belongs to the rail alone. The step card's table draws every sub-step, because the rail is the column running out of room and the card is the one that opened to show detail.";
  if (state.selectable === false)
    return "Rows become buttons only when a page says what selecting one does. Without that handler nothing is tabbable in the rail, which is the honest reading of a view nobody can act on.";
  if (state.quickActions === false && facts.withActions > 0)
    return "An action with nothing behind it is a dead control, so the tracker draws none. Give it onStepAction and each one appears as a quiet xs button, beside the row in the rail and again in the step card's header.";
  if (state.customStatus === false && facts.custom > 0)
    return "A status nobody registered is not an error and not a fourth state: it normalises to not started, which is why an unregistered step looks grey and unfinished rather than broken.";
  if (state.fillHeight === true)
    return "Fill mode hands the grid the viewport and lets each column scroll inside its own card. The offset is the height of whatever the app already put above it — subtract too little and the last row hides under the chrome.";
  return "One object in, one screen out: the percentage, the tallies, the sub-step counters and both roll-up lists are all computed from the steps, so the only props left are the ones about drawing.";
};

export function WorkflowTrackerPlayground() {
  const playground = usePlayground(workflowConfig);
  return (
    <Playground
      playground={playground}
      code={workflowCode}
      preview={Keyed}
      filename="WorkflowTrackerDemo.tsx"
      hint={hintFor}
    />
  );
}

export default WorkflowTrackerPlayground;
