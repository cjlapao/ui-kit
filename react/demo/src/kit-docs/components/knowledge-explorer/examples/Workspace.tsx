import { KnowledgeExplorer } from "@cjlapao/ui-kit";
import type { MemoryRecord } from "@cjlapao/ui-kit";

const RECORDS: MemoryRecord[] = [
  {
    id: "refresh",
    title: "Refresh tokens rotate on every fourth call",
    summary:
      "A rotated refresh token invalidates its sibling, so two parallel requests must not both try.",
    kind: "lesson",
    topic: "Authentication",
    status: "active",
    usage: { retrievalCount: 41, lastRetrievedAt: "2025-03-02" },
  },
  {
    id: "logout",
    title: "Session loss returns to the last route",
    summary: "The sign-out handoff keeps the intended destination so the retry lands where the reader was.",
    kind: "convention",
    topic: "Authentication",
    status: "active",
  },
  {
    id: "retry",
    title: "Retry budget is two, then surface the failure",
    summary: "A third attempt hides the error long enough that the reader assumes the request died.",
    kind: "decision",
    topic: "Transport",
    status: "needs-review",
  },
  {
    id: "fixtures",
    title: "Fixtures carry a clock, never the wall",
    summary: "Anything time-dependent takes an injected clock so the assertion can move it.",
    kind: "convention",
    topic: "Testing",
    status: "active",
  },
  {
    id: "legacy",
    title: "The legacy cookie bridge is gone",
    summary: "Superseded by the token exchange; kept because a support article still points at it.",
    kind: "pitfall",
    topic: "Authentication",
    status: "superseded",
  },
];

/**
 * The shortest working workspace: one array in, both views out, and nothing controlled.
 *
 * `defaultView` names the view the column opens with and the component keeps the state from
 * there, so the library's Show map button and the map's Show library pill work without a
 * single line of page state. `defaultSelectedId` does the same for the inspector column,
 * which simply is not in the document until a memory is chosen.
 *
 * The card actions, the legend, the results count, the camera pill and the map's whole key
 * story are the component's own — none of them are props, and none of them need wiring.
 */
export default function Workspace() {
  return (
    <div className="w-full">
      <KnowledgeExplorer
        memories={RECORDS}
        defaultView="library"
        defaultSelectedId="refresh"
        inspectorTitle="What we learned"
      />
    </div>
  );
}
