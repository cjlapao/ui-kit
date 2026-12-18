import { useState } from "react";
import { AgentMap } from "@cjlapao/ui-kit";
import type { AgentMapAgent, AgentMapProject } from "@cjlapao/ui-kit";

const FLEET: AgentMapProject[] = [
  {
    id: "atlas",
    name: "Atlas",
    agents: [
      { id: "atlas-1", name: "Builder", status: "working", activity: "Implementing checkout" },
      {
        id: "atlas-2",
        name: "Reviewer",
        status: "attention",
        activity: "Waiting for approval",
        identity: "bip",
      },
      { id: "atlas-3", name: "Tester", status: "blocked", activity: "Blocked on failing CI" },
    ],
  },
  {
    id: "orbit",
    name: "Orbit",
    agents: [
      { id: "orbit-1", name: "Builder", status: "completed", activity: "Implementation complete" },
      { id: "orbit-2", name: "Reviewer", status: "completed", activity: "Review complete" },
    ],
  },
];

/**
 * Both halves of the map can be held by the page instead: `expandedProjectId` decides which
 * project is open, `selectedAgentId` decides whose inspector is showing. The map never moves
 * either on its own when you pass them — it asks, through `onExpandedProjectChange` and
 * `onAgentSelect`, and you decide whether to agree.
 *
 * `onAgentSelect` is handed the agent *and* the project it belongs to, because agent ids are
 * unique across the whole fleet while names are not. `onSelectionClear` is the map's way of
 * asking to shut the inspector after a press somewhere else on the card.
 *
 * `renderAgentDetails` is where your own rows go: they are appended under the inspector's
 * built-in name, status and current activity, so the card never has to know what a project
 * chat is.
 */
export default function Selection() {
  const [expanded, setExpanded] = useState<string | null>("atlas");
  const [selected, setSelected] = useState<string | null>(null);
  const [lastTold, setLastTold] = useState("nothing chosen yet");

  const renderAgentDetails = (agent: AgentMapAgent, project: AgentMapProject) => (
    <a
      className="mt-3 inline-block text-xs text-blue-600 underline dark:text-blue-400"
      href={`/chat/${project.id}/${agent.id}`}
    >
      Open the project chat for {agent.name}
    </a>
  );

  return (
    <div className="w-full space-y-2">
      <AgentMap
        projects={FLEET}
        expandedProjectId={expanded}
        onExpandedProjectChange={setExpanded}
        selectedAgentId={selected}
        onAgentSelect={(agent, project) => {
          setSelected(agent.id);
          setLastTold(`${agent.name} in ${project.name}`);
        }}
        onSelectionClear={() => setSelected(null)}
        renderAgentDetails={renderAgentDetails}
      />
      <p className="text-xs text-neutral-500 dark:text-neutral-400">
        Open project: <code>{expanded ?? "—"}</code> · Last told: <code>{lastTold}</code>
      </p>
    </div>
  );
}
