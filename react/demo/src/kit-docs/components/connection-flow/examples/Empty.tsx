import { ConnectionFlow } from "@cjlapao/ui-kit";
import type { ConnectionFlowNode } from "@cjlapao/ui-kit";

/**
 * An empty graph is a real state, not a broken one: an array with nothing in it
 * draws the kit’s own EmptyState, and so does an array whose every card was
 * dropped for a missing id.
 *
 * `emptyMessage` names the title only. The subtitle underneath it is the kit’s
 * sentence and no prop reaches it, which is the one thing to know before
 * localising this screen.
 */
const NOTHING: ConnectionFlowNode[] = [];

export default function Empty() {
  return (
    <div className="flex w-full min-w-0 flex-col gap-4">
      <ConnectionFlow
        nodes={NOTHING}
        title="Pull requests"
        showControls={false}
        progressType="none"
        height={180}
      />
      <ConnectionFlow
        nodes={NOTHING}
        title="Deploys from the last hour"
        emptyMessage="No deploys for this branch yet"
        showControls={false}
        progressType="none"
        height={180}
      />
      <p className="text-xs leading-5 text-neutral-500 dark:text-neutral-400">
        Both are the same component with a different <code>emptyMessage</code>. The
        second card reads the override; the line below it says <em>Nothing to show</em>
        and <em>No steps have been reported for this flow.</em> in both, because those
        two are the kit’s and no prop reaches them.
      </p>
    </div>
  );
}
