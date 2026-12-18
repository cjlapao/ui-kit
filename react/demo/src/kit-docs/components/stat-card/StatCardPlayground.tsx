/**
 * The Stat Card page's playground, driven by the schema in
 * `statCardPlayground.ts`.
 *
 * What the stage owns is the frame the card has always been previewed in — a
 * `max-w-xs` slot on the left of the panel, widened to the whole panel when the
 * drilldown is asked to fill the test area — plus a reading of what the card
 * actually is in the document: whether it became a button, whether the overlay
 * said it can open a dialog, what the live counter currently says, and what the
 * progress bar publishes. Those lines are read out of the DOM rather than
 * re-derived from the knobs, so they can disagree with the controls and do not.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { StatCard } from "@cjlapao/ui-kit";
import type { StatCardProps } from "@cjlapao/ui-kit";
import { Playground, usePlayground } from "../../shared/playground";
import type { PlaygroundPreviewProps } from "../../shared/playground";
import { STAT_CONFIG, hintFor, statCardCode, statPropsOf } from "./statCardPlayground";
import {
  CAPTION_ATTR,
  CARD_ATTR,
  FACT_ATTR,
  REPORT_ATTR,
  ROOT_ATTR,
  STAGE_ATTR,
  STAGE_CAPTION,
  STAGE_CLASS,
  STAGE_HINT,
  captionOf,
  sameFacts,
  setOutageArmed,
  statFactsOf,
  type StatFacts,
} from "./statCardFixture";

/**
 * The attributes worth re-reading the document for. Deliberately not `class`
 * or `style`: the card rewrites those on its own while the pulse swells and the
 * bar fills, and an observer watching them watches itself.
 */
const WATCHED = [
  "role",
  "tabindex",
  "aria-haspopup",
  "aria-expanded",
  "aria-disabled",
  "aria-label",
  "aria-labelledby",
  "aria-valuenow",
  "data-active",
  "data-gradient",
];

const FACT_ROWS: { label: string; read: (facts: StatFacts) => string }[] = [
  {
    label: "The card itself",
    read: (facts) => (facts.role === "button" ? "role of button" : "one div, no role"),
  },
  {
    label: "In the tab order",
    read: (facts) => (facts.tabIndex === "0" ? "yes — Enter and Space activate it" : "no"),
  },
  {
    label: "The overlay",
    read: (facts) =>
      facts.hasPopup === "dialog"
        ? `says it can open a dialog${facts.expanded === "true" ? ", and it is open" : ""}`
        : "nothing anchored to it",
  },
  {
    label: "Live counter",
    read: (facts) => (facts.live ? `announcing ${facts.live}` : "silent"),
  },
  {
    label: "Progress",
    read: (facts) =>
      facts.progressValues.length === 0
        ? "no progress bar in the tree"
        : facts.progressValues.every((value) => value === "")
          ? `${facts.progressValues.length} progress bar, indeterminate`
          : `${facts.progressValues.length} progress bar, ${facts.progressValues.join(" and ")}`,
  },
  {
    label: "Named by",
    read: (facts) =>
      facts.progressNames.filter(Boolean).length > 0
        ? facts.progressNames.filter(Boolean).join(", ")
        : "nothing",
  },
  {
    label: "Loader",
    read: (facts) => (facts.skeleton ? "placeholders, hidden from the tree" : "none"),
  },
  {
    label: "Rows fetched",
    read: (facts) => (facts.rows > 0 ? `${facts.rows} in the open list` : "none"),
  },
  {
    label: "Buttons inside",
    read: (facts) => `${facts.buttons}`,
  },
];

function Stage({ state, data }: PlaygroundPreviewProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const fill = state.ddFill === true;
  const [width, setWidth] = useState<number | undefined>(undefined);
  const [facts, setFacts] = useState<StatFacts>(() => statFactsOf(null));
  const [pressed, setPressed] = useState("nothing yet");
  const activate = useCallback(() => setPressed("the card itself"), []);
  const pick = useCallback(
    (title: unknown) => setPressed(`the row ${String(title ?? "")}`),
    [],
  );

  const props = useMemo(
    () => statPropsOf(state, data, { stageWidth: width, onActivate: activate, onPick: pick }),
    [state, data, width, activate, pick],
  );

  // The card's props change with the knobs; the outage is armed by the control
  // and consumed by the request that fails, so one armed flip = one failure.
  useEffect(() => {
    setOutageArmed(state.ddFlaky === true);
  }, [state.ddFlaky]);

  // A menu asked to fill the test area opens at the width the stage measures.
  useEffect(() => {
    const node = stageRef.current;
    if (!node) return;
    const read = () => {
      const next = node.clientWidth || undefined;
      setWidth((current) => (current === next ? current : next));
    };
    read();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(read);
    observer.observe(node);
    return () => observer.disconnect();
  }, [fill]);

  // Read the document the card rendered — never a guess from the knobs. The
  // list the card opens is portalled to the body, outside this stage's own
  // subtree, so the observer watches the document and reads the card plus
  // whatever dialog is open. `sameFacts` is what keeps that breadth cheap: an
  // unrelated change re-reads the tree and changes nothing.
  useEffect(() => {
    const node = rootRef.current;
    if (!node) return;
    const sync = () => {
      const next = statFactsOf(node);
      setFacts((current) => (sameFacts(current, next) ? current : next));
    };
    sync();
    if (typeof MutationObserver === "undefined") return;
    const observer = new MutationObserver(sync);
    observer.observe(document.body, {
      attributes: true,
      attributeFilter: WATCHED,
      childList: true,
      subtree: true,
    });
    return () => observer.disconnect();
  }, [state]);

  const knobs = {
    loading: state.loading === true,
    paged: state.paged === true,
  };
  const rows = [...FACT_ROWS, { label: "Last activation", read: () => pressed }];
  // A fresh card when the list is attached or detached: its pages, its scroll
  // position and its failure all belong to one mount.
  const cardKey = `${String(state.drilldownOn)}:${String(state.ddFlaky)}:${String(width ?? 0)}`;

  return (
    <div
      ref={rootRef}
      {...{ [ROOT_ATTR]: "true" }}
      className={`${STAGE_CLASS} flex w-full flex-col gap-3`}
    >
      <div className="flex w-full flex-col gap-3 rounded-lg border border-dashed border-neutral-300 p-4 dark:border-neutral-700">
        <p
          {...{ [CAPTION_ATTR]: "true" }}
          className="text-xs leading-5 text-neutral-500 dark:text-neutral-400"
        >
          <strong className="font-semibold text-neutral-700 dark:text-neutral-200">
            {STAGE_CAPTION}
          </strong>{" "}
          — {captionOf(facts, knobs)}
        </p>
        <div
          ref={stageRef}
          {...{ [STAGE_ATTR]: "true" }}
          className={fill ? "w-full" : "w-full max-w-xs"}
        >
          <div
            {...{ [CARD_ATTR]: "true" }}
            className={fill ? "mr-auto w-full max-w-xs" : undefined}
          >
            <StatCard key={cardKey} {...(props as StatCardProps)} />
          </div>
        </div>
      </div>
      <dl
        {...{ [REPORT_ATTR]: "true" }}
        className="grid gap-x-4 gap-y-1 text-xs text-neutral-600 dark:text-neutral-300 sm:grid-cols-2"
      >
        {rows.map((row) => (
          <div
            key={row.label}
            {...{ [FACT_ATTR]: row.label }}
            className="flex items-baseline justify-between gap-3 border-b border-dashed border-neutral-200 py-1 last:border-0 dark:border-neutral-800"
          >
            <dt className="text-neutral-500 dark:text-neutral-400">{row.label}</dt>
            <dd className="text-right font-medium">{row.read(facts)}</dd>
          </div>
        ))}
      </dl>
      <p className="text-xs leading-5 text-neutral-500 dark:text-neutral-400">{STAGE_HINT}</p>
    </div>
  );
}

export const StatCardPlayground = () => {
  const playground = usePlayground(STAT_CONFIG);
  return (
    <Playground
      playground={playground}
    preview={Stage}
    code={statCardCode}
    filename="UsageStats.tsx"
      hint={hintFor}
    />
  );
};

export default StatCardPlayground;
