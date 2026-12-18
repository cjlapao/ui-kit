/**
 * The Connection Flow page's playground, driven by the schema in
 * `connectionFlowPlayground.ts`.
 *
 * What the stage owns is the frame the flow has always been previewed in: the
 * release run at the panel's full width, its own selection readout underneath.
 * On top of that sits a reading of what the component actually built — whether
 * a `Panel` is holding it, how many cards a Tab can reach, what the camera
 * settled on, what the live region last said. Those lines come out of the
 * document rather than off the knobs, so they can disagree with the controls
 * and do not.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ConnectionFlow } from "@cjlapao/ui-kit";
import type { ConnectionFlowProps } from "@cjlapao/ui-kit";
import { Playground, usePlayground } from "../../shared/playground";
import type { PlaygroundPreviewProps } from "../../shared/playground";
import {
  FLOW_CONFIG,
  connectionFlowCode,
  flowPropsOf,
  hintFor,
} from "./connectionFlowPlayground";
import {
  APP_COPY,
  CAPTION_ATTR,
  FACT_ATTR,
  FLOW_ATTR,
  FACT_LABELS,
  REPORT_ATTR,
  ROOT_ATTR,
  STAGE_ATTR,
  STAGE_CAPTION,
  STAGE_CLASS,
  STAGE_HINT,
  captionOf,
  factRowsOf,
  flowFactsOf,
  sameFacts,
  type FlowFacts,
} from "./connectionFlowFixture";

/**
 * The attributes worth re-reading the document for. Deliberately not `class`
 * or `style`: the canvas rewrites those every frame it animates a dot, and an
 * observer watching them watches itself.
 */
const WATCHED = [
  "data-follow-mode",
  "data-edit-mode",
  "data-variant",
  "data-tone",
  "data-active",
  "data-disabled",
  "tabindex",
  "role",
  "aria-label",
  "aria-pressed",
  "aria-valuenow",
];

function Stage({ state, set }: PlaygroundPreviewProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [facts, setFacts] = useState<FlowFacts>(() => flowFactsOf(null));
  const [selected, setSelected] = useState("");
  const [asked, setAsked] = useState("");

  const sync = useCallback(() => {
    const node = rootRef.current;
    if (!node) return;
    const next = flowFactsOf(node);
    setFacts((current) => (sameFacts(current, next) ? current : next));
  }, []);

  const activate = useCallback((id: string) => {
    setSelected(id);
  }, []);
  const request = useCallback((text: string) => {
    setAsked(text);
  }, []);
  const follow = useCallback(
    (mode: string) => {
      set("followMode", mode);
      sync();
    },
    [set, sync],
  );

  const props = useMemo(
    () =>
      flowPropsOf(state, {
        onActivate: activate,
        onFollowModeChange: follow,
        onEditRequest: request,
      }),
    [state, activate, follow, request],
  );

  // The document is the source of truth. Camera mode, the loader, the live
  // region and the hit layer all appear and disappear on their own schedule,
  // so the stage watches the subtree rather than trusting the knobs — and
  // re-reads on the gestures that move the camera, whose only trace is text.
  useEffect(() => {
    sync();
    if (typeof MutationObserver === "undefined") return;
    const observer = new MutationObserver(sync);
    observer.observe(document.body, {
      attributes: true,
      attributeFilter: WATCHED,
      childList: true,
      subtree: true,
      characterData: true,
    });
    return () => observer.disconnect();
  }, [state, sync]);

  const editMode = state.editMode === true;
  const loading = state.loading === true;
  const rows = factRowsOf({ editMode }).map((row) =>
    row.label === FACT_LABELS.pressed
      ? { ...row, read: () => (selected ? `the card “${selected}”` : "") }
      : row,
  );
  if (editMode) {
    rows.push({
      label: "What the kit asked for",
      read: () => (asked ? `“${asked}”` : "nothing yet — it only ever asks"),
    });
  }

  // A new mount when the graph itself changes shape: ghosts, expansion state
  // and the camera's memory all belong to one run.
  const flowKey = [
    String(state.childLayout),
    String(state.emptyGraph),
    String(state.topology),
    String(state.editMode),
  ].join(":");

  return (
    <div
      ref={rootRef}
      {...{ [ROOT_ATTR]: "true" }}
      className={`${STAGE_CLASS} flex w-full flex-col gap-3`}
      onWheel={sync}
      onPointerDown={sync}
      onScroll={sync}
    >
      <div className="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-dashed border-neutral-300 p-4 dark:border-neutral-700">
        <p
          {...{ [CAPTION_ATTR]: "true" }}
          className="text-xs leading-5 text-neutral-500 dark:text-neutral-400"
        >
          <strong className="font-semibold text-neutral-700 dark:text-neutral-200">
            {STAGE_CAPTION}
          </strong>{" "}
          — {captionOf(facts, { loading, editMode })}
        </p>
        <div
          {...{ [STAGE_ATTR]: "true" }}
          className="w-full min-w-0 space-y-2"
        >
          <div {...{ [FLOW_ATTR]: "true" }} className="w-full min-w-0">
            <ConnectionFlow key={flowKey} {...(props as unknown as ConnectionFlowProps)} />
          </div>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            {selected ? APP_COPY.selected(selected) : APP_COPY.unselected}
          </p>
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

export const ConnectionFlowPlayground = () => {
  const playground = usePlayground(FLOW_CONFIG);
  return (
    <Playground
      playground={playground}
      preview={Stage}
      code={connectionFlowCode}
      filename="ReleaseCanaryFlow.tsx"
      hint={hintFor}
    />
  );
};

export default ConnectionFlowPlayground;
