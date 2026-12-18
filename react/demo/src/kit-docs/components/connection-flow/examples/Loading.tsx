import { useState } from "react";
import { CONNECTION_FLOW_LOADERS, ConnectionFlow } from "@cjlapao/ui-kit";
import type { ConnectionFlowLoader, ConnectionFlowNode } from "@cjlapao/ui-kit";

/**
 * Three loaders, one switch. `skeleton` draws placeholder cards in the graph's
 * own shape, `spinner` puts one named spinner where the canvas was, and
 * `progress` is the completion figure of the header shown on its own.
 *
 * Whichever is picked, the canvas underneath is not dimmed — it is absent. No
 * cards, no routes, no zoom buttons, so there is nothing left on it for a
 * keyboard to reach while the run has not arrived.
 */
const NODES: ConnectionFlowNode[] = [
  { id: "checkout", title: "Checkout", status: "succeeded" },
  { id: "compile", title: "Compile", subtitle: "matrix: 4 jobs", status: "running", active: true },
  { id: "smoke", title: "Smoke tests", status: "pending" },
  { id: "publish", title: "Publish", status: "pending" },
];

export default function Loading() {
  const [loading, setLoading] = useState(true);
  const [loaderType, setLoaderType] = useState<ConnectionFlowLoader>("skeleton");

  return (
    <div className="flex w-full min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          aria-pressed={loading}
          onClick={() => setLoading((current) => !current)}
          className="rounded-md border border-neutral-300 px-2.5 py-1 text-xs font-medium text-neutral-700 dark:border-neutral-700 dark:text-neutral-200"
        >
          {loading ? "Stop loading" : "Load again"}
        </button>
        {CONNECTION_FLOW_LOADERS.map((loader) => (
          <button
            key={loader}
            type="button"
            aria-pressed={loaderType === loader}
            onClick={() => setLoaderType(loader)}
            className="rounded-md border border-neutral-300 px-2.5 py-1 text-xs font-medium text-neutral-700 dark:border-neutral-700 dark:text-neutral-200"
          >
            {loader}
          </button>
        ))}
      </div>
      <ConnectionFlow
        nodes={NODES}
        loading={loading}
        loaderType={loaderType}
        progress={0.4}
        title="Nightly index build"
        subtitle="02:00 every day"
        showControls={false}
        height={260}
      />
      <p className="text-xs leading-5 text-neutral-500 dark:text-neutral-400">
        The header is not covered by <code>loading</code>: its title, its tag and its
        completion bar keep drawing while the graph is replaced. The bar only appears
        once <code>progressType</code> is not <code>none</code> and a completion figure
        exists, and its spinner is withheld at 100%.
      </p>
    </div>
  );
}
