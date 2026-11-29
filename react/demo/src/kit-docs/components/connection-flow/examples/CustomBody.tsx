import {
  ConnectionFlow,
  ConnectionFlowNodeBody,
  DEFAULT_LAYOUT_OPTIONS,
  NODE_METRICS,
} from "@cjlapao/ui-kit";
import type { ConnectionFlowNode, LaidOutNode } from "@cjlapao/ui-kit";

/**
 * `renderNode` replaces the body of a card, not the card: the surface, its
 * connectors and every route into and out of it are still drawn by the flow.
 *
 * What surprises people is that it is one decision for the whole graph. The kit
 * calls it for every card and uses whatever comes back, so a body returned for
 * one card means handing the others back — here by rendering the kit’s own
 * `ConnectionFlowNodeBody` again, with the metrics and options the flow would
 * have used.
 *
 * The layout engine is pure arithmetic and does not measure DOM, so a custom
 * body declares the `height` it needs: routing corridors and row spacing are
 * computed from that figure, not from what renders inside it. A click inside
 * the body has to stop there too, or the card treats it as an activation.
 */
const NODES: ConnectionFlowNode[] = [
  { id: "lint", title: "Lint", status: "succeeded" },
  { id: "scan", title: "Dependency scan", status: "running", active: true, height: 132 },
  { id: "ship", title: "Ship", subtitle: "waits for the scan", status: "pending" },
];

const METRICS = NODE_METRICS.md;
const OPTIONS = DEFAULT_LAYOUT_OPTIONS;
const NO_EXPANSION: ReadonlySet<string> = new Set();

function StandardBody({ laid }: { laid: LaidOutNode }) {
  return (
    <ConnectionFlowNodeBody
      node={laid}
      metrics={METRICS}
      showProgress
      options={OPTIONS}
      expanded={NO_EXPANSION}
      onToggleExpanded={() => undefined}
    />
  );
}

function ArtifactBody({ laid }: { laid: LaidOutNode }) {
  return (
    <div className="flex h-full flex-col justify-between gap-2 px-3 py-2">
      <p className="text-[11px] leading-4 text-neutral-500 dark:text-neutral-400">
        42 packages checked against the advisory feed.
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label={`Open the report for ${laid.node.title}`}
          onClick={(event) => event.stopPropagation()}
          className="rounded border border-neutral-300 px-2 py-0.5 text-[11px] font-medium text-neutral-700 dark:border-neutral-600 dark:text-neutral-200"
        >
          Report
        </button>
        <button
          type="button"
          aria-label={`Retry ${laid.node.title}`}
          onClick={(event) => event.stopPropagation()}
          className="rounded border border-neutral-300 px-2 py-0.5 text-[11px] font-medium text-neutral-700 dark:border-neutral-600 dark:text-neutral-200"
        >
          Retry
        </button>
      </div>
    </div>
  );
}

export default function CustomBody() {
  return (
    <div className="flex w-full min-w-0 flex-col gap-2">
      <ConnectionFlow
        nodes={NODES}
        renderNode={(laid) =>
          laid.id === "scan" ? <ArtifactBody laid={laid} /> : <StandardBody laid={laid} />
        }
        edgeStyle="curved"
        showControls={false}
        height={220}
        fitOnLoad
      />
      <p className="text-xs leading-5 text-neutral-500 dark:text-neutral-400">
        Only the middle card is a custom body; the other two ask the kit for the
        standard one back. Both buttons carry a name of their own and stop the click,
        so activating the card around them stays a deliberate act.
      </p>
    </div>
  );
}
