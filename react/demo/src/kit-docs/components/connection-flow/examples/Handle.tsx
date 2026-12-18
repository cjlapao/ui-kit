import { useRef, useState } from "react";
import { ConnectionFlow } from "@cjlapao/ui-kit";
import type { ConnectionFlowHandle, ConnectionFlowNode } from "@cjlapao/ui-kit";

/**
 * Six commands the flow exposes on a ref, for the cases the canvas buttons do not
 * cover: a toolbar elsewhere on the page, a keyboard shortcut, a viewer that has
 * to frame a specific step after a build finishes.
 *
 * `fit` includes the ghosts a draft leaves on the canvas, so it is the call to
 * make after a drop. `setZoom` is bounded by `minZoom` and `maxZoom`, and a
 * manual zoom or pan pauses following — which is why pausing and resuming are
 * methods rather than something the application wraps around the camera.
 */
const NODES: ConnectionFlowNode[] = [
  { id: "queue", title: "Queued", status: "succeeded" },
  { id: "build", title: "Build", subtitle: "linux · arm64", status: "running", active: true },
  { id: "test", title: "Test", status: "pending" },
  { id: "deploy", title: "Deploy", status: "pending" },
  { id: "verify", title: "Verify", status: "pending" },
];

const BUTTON =
  "rounded-md border border-neutral-300 px-2.5 py-1 text-xs font-medium text-neutral-700 dark:border-neutral-700 dark:text-neutral-200";

export default function Handle() {
  const flow = useRef<ConnectionFlowHandle | null>(null);
  const [scale, setScale] = useState(1);

  return (
    <div className="flex w-full min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={BUTTON} onClick={() => flow.current?.fit()}>
          Fit the run
        </button>
        <button type="button" className={BUTTON} onClick={() => flow.current?.zoomIn()}>
          Zoom in
        </button>
        <button type="button" className={BUTTON} onClick={() => flow.current?.zoomOut()}>
          Zoom out
        </button>
        <button type="button" className={BUTTON} onClick={() => flow.current?.setZoom(1)}>
          Back to 100%
        </button>
        <button
          type="button"
          className={BUTTON}
          onClick={() => flow.current?.pauseFollowing()}
        >
          Stop following
        </button>
        <button
          type="button"
          className={BUTTON}
          onClick={() => flow.current?.resumeFollowing()}
        >
          Follow again
        </button>
        <button
          type="button"
          className={BUTTON}
          onClick={() => flow.current?.dismissGhost("draft-scan")}
        >
          Dismiss the draft
        </button>
      </div>
      <ConnectionFlow
        ref={flow}
        nodes={NODES}
        followMode="following"
        onZoomChange={setScale}
        title="Release candidate"
        height={260}
        minZoom={0.5}
        maxZoom={2}
      />
      <p className="text-xs leading-5 text-neutral-500 dark:text-neutral-400">
        The readout above is <code>onZoomChange</code>, which the flow reports
        whenever the layout or the camera settles — currently {Math.round(scale * 100)}%.{" "}
        <code>dismissGhost</code> removes an unresolved draft, which only exists while{" "}
        <code>editMode</code> is on and a drag has asked for a card that was never
        filled in; calling it at any other time asks the editor, and the editor is
        not there.
      </p>
    </div>
  );
}
