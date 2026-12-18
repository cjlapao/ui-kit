import { AgentMap } from "@cjlapao/ui-kit";
import type { AgentMapProject } from "@cjlapao/ui-kit";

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
      {
        id: "atlas-3",
        name: "Researcher",
        status: "working",
        activity: "Checking sources",
        identity: "bit",
      },
      {
        id: "atlas-4",
        name: "Tester",
        status: "blocked",
        activity: "Blocked on failing CI",
        identity: "hex",
      },
      {
        id: "atlas-5",
        name: "Planner",
        status: "working",
        activity: "Planning the release",
        identity: "io",
      },
      { id: "atlas-6", name: "Analyst", status: "idle", activity: "Waiting for results" },
      { id: "atlas-7", name: "Writer", status: "completed", activity: "Documentation complete" },
      { id: "atlas-8", name: "Auditor", status: "working", activity: "Checking the diff" },
    ],
  },
  {
    id: "orbit",
    name: "Orbit",
    agents: [
      { id: "orbit-1", name: "Builder", status: "completed", activity: "Implementation complete" },
      { id: "orbit-2", name: "Reviewer", status: "completed", activity: "Review complete" },
      { id: "orbit-3", name: "Tester", status: "completed", activity: "Tests passed" },
    ],
  },
];

/**
 * One array in, a map out. Each project is a hub and each agent an orb on the ring around
 * its hub; the header counts, the status legend and the inspector are all read from the same
 * `projects` you passed, which is why the only required prop is the fleet itself.
 *
 * Nothing here is controlled. `defaultExpandedProjectId` names the project that opens first
 * and the map keeps the rest — a hub click opens a project, an orb click opens the inspector,
 * a press anywhere else on the card shuts it.
 *
 * The header counts are a plain sentence, not a badge per project: working agents, projects,
 * agents needing attention, and blocked agents only when something is actually blocked.
 */
export default function Fleet() {
  return <AgentMap projects={FLEET} defaultExpandedProjectId="atlas" live />;
}
