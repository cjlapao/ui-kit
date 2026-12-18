import { useState } from "react";
import { NetworkGraph } from "@cjlapao/ui-kit";
import { communities, makeNetwork } from "../data";

const { nodes, edges } = makeNetwork(60);

export default function Announce() {
  const [last, setLast] = useState("nothing selected");
  return (
    <div className="space-y-3">
      <p className="text-sm">
        Tab to the canvas and walk it with the arrows, then press Enter — or click
        a node. The sentence under the graph is what the selection callback was
        handed; the polite line inside the component is what a reader heard from
        the same event.
      </p>
      <NetworkGraph
        nodes={nodes}
        edges={edges}
        communities={communities}
        height={300}
        variant="subtle"
        ariaLabel="Service topology"
        showLabels
        onNodeSelect={(node) =>
          setLast(node ? node.label ?? node.id : "nothing selected")
        }
      />
      <p className="text-xs text-neutral-500 dark:text-neutral-400">
        Last selection: {last}
      </p>
    </div>
  );
}
