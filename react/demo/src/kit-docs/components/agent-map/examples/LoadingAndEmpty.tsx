import { useState } from "react";
import { AgentMap, AiRobot, EmptyState } from "@cjlapao/ui-kit";
import type {
  AgentMapAgent,
  AgentMapLoaderType,
  AgentMapProject,
  AgentMapStatus,
} from "@cjlapao/ui-kit";

const build = (project: string, count: number, status: AgentMapStatus): AgentMapAgent[] =>
  Array.from({ length: count }, (_, index) => ({
    id: `${project}-${index + 1}`,
    name: `Agent ${index + 1}`,
    status,
    activity:
      status === "idle"
        ? "Waiting for capacity"
        : status === "working"
          ? "Implementing the release"
          : "Work complete",
  }));

const BUSY: AgentMapProject[] = [
  { id: "atlas", name: "Atlas", agents: build("atlas", 6, "working") },
  { id: "orbit", name: "Orbit", agents: build("orbit", 3, "completed") },
];

const IDLE: AgentMapProject[] = [
  { id: "atlas", name: "Atlas", agents: build("atlas", 4, "idle") },
  { id: "orbit", name: "Orbit", agents: build("orbit", 2, "idle") },
];

const LOADER_TYPES: AgentMapLoaderType[] = ["spinner", "progress", "skeleton"];

/**
 * Three states the card answers on its own, from props alone.
 *
 * `loading` pins an overlay over the map — a spinner, or a `progress` bar reading
 * `loaderProgress` — and the header's counts become a pulsing placeholder so nobody reads a
 * stale total. `loaderType="skeleton"` is the exception: it replaces the map with hub-shaped
 * placeholders instead, as many as `skeletonProjects` says, and draws no overlay at all.
 *
 * An empty `projects` array is not the same as nobody working. With no projects the card
 * answers with its own empty view, which you can hand a whole `EmptyState` of your own
 * through `emptyProjects`; with projects whose agents are all idle, the map stays on screen
 * and says so through a `status` region whose words are `noActiveAgentsMessage`.
 */
export default function LoadingAndEmpty() {
  const [kind, setKind] = useState<"loading" | "idle" | "empty">("loading");
  const [loaderType, setLoaderType] = useState<AgentMapLoaderType>("spinner");

  return (
    <div className="w-full space-y-3">
      <div className="flex flex-wrap gap-1">
        {(["loading", "idle", "empty"] as const).map((each) => (
          <button
            key={each}
            type="button"
            className={`rounded-md border px-2 py-1 text-xs ${
              kind === each
                ? "border-blue-500 text-blue-600 dark:text-blue-400"
                : "border-neutral-200 text-neutral-600 dark:border-neutral-700 dark:text-neutral-400"
            }`}
            onClick={() => setKind(each)}
          >
            {each}
          </button>
        ))}
        <span className="mx-1 self-center text-neutral-300 dark:text-neutral-700">|</span>
        {LOADER_TYPES.map((each) => (
          <button
            key={each}
            type="button"
            disabled={kind !== "loading"}
            className={`rounded-md border px-2 py-1 text-xs disabled:opacity-40 ${
              loaderType === each
                ? "border-blue-500 text-blue-600 dark:text-blue-400"
                : "border-neutral-200 text-neutral-600 dark:border-neutral-700 dark:text-neutral-400"
            }`}
            onClick={() => setLoaderType(each)}
          >
            {each}
          </button>
        ))}
      </div>

      <AgentMap
        projects={kind === "empty" ? [] : kind === "idle" ? IDLE : BUSY}
        loading={kind === "loading"}
        loaderType={loaderType}
        loaderProgress={45}
        loadingMessage="Fetching the fleet"
        skeletonProjects={3}
        noActiveAgentsMessage="Every agent is parked. Nothing is running right now."
        emptyProjects={
          <EmptyState
            variant="plain"
            dashed={false}
            iconBackground={false}
            icon={<AiRobot size="md" paused />}
            title="No projects to display"
            subtitle="Agent activity will appear here when projects are available."
          />
        }
      />
    </div>
  );
}
