import {
  WorkflowTrackerRail,
  type WorkflowData,
} from "@cjlapao/ui-kit";

// The same 260px rail twice, so the only difference between them is two props.
//
// Left: `side` + `wrap` — the shape earlier releases drew. The badge travels
// with the label, so the two share one line's width, and the label breaks to
// whatever height the copy needs. Roomy, and a two-line row is four rows deep
// before anyone notices.
//
// Right: `below` + `clamp` — the badge gets a line of its own and every row is
// exactly as tall as its type. The badge is capped rather than dropped, so a
// `2 retries` chip ellipsizes to `2 retries…` before the label ever has to.
const data: WorkflowData = {
  title: "Preview environment",
  eyebrow: "Pull request 412",
  live: true,
  activeStepId: "provision",
  steps: [
    {
      id: "checkout",
      label: "Check out the contribution branch and its submodules",
      status: "done",
      meta: "runner · eu-west-1",
    },
    {
      id: "provision",
      label: "Provision the ephemeral environment",
      status: "running",
      badge: "2 retries",
      meta: "terraform · 41 resources",
      subSteps: [
        {
          id: "volume",
          label: "Attach the persistent volume to the runner",
          status: "running",
          note: "nvme0n1 mounted at /var/lib/postgres",
          badge: "cached",
          duration: "3s",
        },
        {
          id: "secrets",
          label: "Fetch the signing keys from the vault",
          status: "done",
          duration: "1s",
        },
      ],
    },
    {
      id: "migrate",
      label: "Apply the pending migrations against the throwaway database",
      status: "attention",
      badge: "1 warning",
      meta: "pg 16 · 12 migrations",
    },
    {
      id: "preview",
      label: "Publish the preview URL",
      status: "not_started",
    },
  ],
};

export default function ClampedRail() {
  return (
    <div className="flex w-full flex-wrap items-start gap-4">
      <WorkflowTrackerRail
        data={data}
        statusPillPlacement="side"
        rowTextFitting="wrap"
        style={{ width: 260 }}
      />
      <WorkflowTrackerRail
        data={data}
        statusPillPlacement="below"
        rowTextFitting="clamp"
        style={{ width: 260 }}
      />
    </div>
  );
}
