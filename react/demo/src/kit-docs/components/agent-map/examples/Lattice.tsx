import { useState } from "react";
import { AgentMap } from "@cjlapao/ui-kit";
import type { AgentMapProject, PanelVariant, TrueColor } from "@cjlapao/ui-kit";

const FLEET: AgentMapProject[] = [
  {
    id: "atlas",
    name: "Atlas",
    agents: [
      { id: "atlas-1", name: "Builder", status: "working", activity: "Implementing checkout" },
      { id: "atlas-2", name: "Reviewer", status: "attention", activity: "Waiting for approval" },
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

const TONES: TrueColor[] = ["blue", "emerald", "violet", "amber"];
const VARIANTS: PanelVariant[] = ["elevated", "outlined", "subtle"];

/**
 * The lattice is the card's background, not decoration you have to build: `grid` picks the
 * pattern — crossing lines, or dots on a step — along with the step size, the dot size, how
 * opaque it sits under the map and how it fades toward the edges. Pass `grid={false}` for a
 * plain card, and `grid.shimmer` only does anything to dots.
 *
 * Its colour is `gridTone`, which by default follows the card's own `panelTone` and falls
 * back to the kit's blue when the card is untinted; `glowTone` is the separate halo the card
 * throws behind itself. Both are true colours, so a violet map can keep a blue lattice.
 */
export default function Lattice() {
  const [tone, setTone] = useState<TrueColor>("blue");
  const [variant, setVariant] = useState<PanelVariant>("elevated");

  return (
    <div className="w-full space-y-3">
      <div className="flex flex-wrap gap-1">
        {TONES.map((each) => (
          <button
            key={each}
            type="button"
            className={`rounded-md border px-2 py-1 text-xs ${
              tone === each
                ? "border-blue-500 text-blue-600 dark:text-blue-400"
                : "border-neutral-200 text-neutral-600 dark:border-neutral-700 dark:text-neutral-400"
            }`}
            onClick={() => setTone(each)}
          >
            {each}
          </button>
        ))}
        <span className="mx-1 self-center text-neutral-300 dark:text-neutral-700">|</span>
        {VARIANTS.map((each) => (
          <button
            key={each}
            type="button"
            className={`rounded-md border px-2 py-1 text-xs ${
              variant === each
                ? "border-blue-500 text-blue-600 dark:text-blue-400"
                : "border-neutral-200 text-neutral-600 dark:border-neutral-700 dark:text-neutral-400"
            }`}
            onClick={() => setVariant(each)}
          >
            {each}
          </button>
        ))}
      </div>

      <AgentMap
        projects={FLEET}
        defaultExpandedProjectId="atlas"
        panelVariant={variant}
        panelTone={tone}
        raisedSurface={variant === "elevated"}
        grid={{
          pattern: "dots",
          size: 28,
          dotSize: 2,
          shimmer: true,
          opacity: 0.4,
          fade: "radial",
          fadeStart: 20,
        }}
        glowTone={tone}
      />
    </div>
  );
}
