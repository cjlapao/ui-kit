import { SmartValue } from "@cjlapao/ui-kit";
import type { SmartVariableGroup } from "@cjlapao/ui-kit";

const GROUPS: SmartVariableGroup[] = [
  {
    id: "job",
    label: "Job",
    icon: "Clock",
    tone: "sky",
    variables: [
      {
        key: "CRON",
        label: "Schedule",
        description: "When the job runs.",
        value: "0 3 * * *",
      },
      {
        key: "RECIPIENT",
        label: "Notify",
        description: "Declared, but nobody has filled it in yet.",
      },
      {
        key: "WEBHOOK_SECRET",
        label: "Webhook secret",
        description: "Never shown in clear.",
        secret: true,
        value: "s3cr3t-value",
      },
    ],
  },
  {
    id: "cluster",
    label: "Cluster",
    icon: "Server",
    tone: "amber",
    variables: [
      {
        key: "REPLICA_COUNT",
        label: "Replicas",
        description: "Only known when the job runs.",
        runtime: true,
      },
    ],
  },
];

const SCHEDULE = "Run {{ var::job::CRON }} into {{ var::cluster::REPLICA_COUNT }}";
const SECRETS = "Post to {{ var::job::WEBHOOK_SECRET }}";
const BROKEN = "Notify {{ var::job::RECIPIENT }} about {{ var::job::NOPE }}";

/**
 * The read-only twin: the same string, drawn as badges, with nothing to type
 * into. Each state has its own look, and each of them is the same component —
 * this is where the badge palette lives, which is why the field's preview and
 * this can never drift apart.
 */
export default function ReadonlyTwin() {
  return (
    <div className="flex flex-col gap-5">
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide opacity-70">
          Token view, toggle revealed on hover
        </p>
        <SmartValue value={SCHEDULE} groups={GROUPS} tone="sky" />
      </div>
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide opacity-70">
          Value view, toggle always shown — the secret stays masked
        </p>
        <SmartValue
          value={SECRETS}
          groups={GROUPS}
          tone="sky"
          defaultViewMode="value"
          alwaysShowToggle
        />
      </div>
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide opacity-70">
          A declared variable with no value, and a name no group declares
        </p>
        <SmartValue
          value={BROKEN}
          groups={GROUPS}
          tone="sky"
          defaultViewMode="value"
          alwaysShowToggle
        />
      </div>
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide opacity-70">
          A value with no tokens at all
        </p>
        <SmartValue value="nightly" groups={GROUPS} tone="sky" alwaysShowToggle />
      </div>
      <p className="text-xs opacity-60">
        The badges wear their group&rsquo;s tone, not the &ldquo;tone&rdquo; prop
        passed here — that one only colours the toggle. A value holding no token
        is the plain string: no badges, and no toggle either, however loudly it
        is asked for.
      </p>
    </div>
  );
}
