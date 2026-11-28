import {
  VariablePicker,
  type SmartVariable,
  type SmartVariableGroup,
  type SmartVariableResolution,
} from "@cjlapao/ui-kit";

const GROUPS: SmartVariableGroup[] = [
  {
    id: "app",
    label: "Environment",
    tone: "violet",
    variables: [
      {
        key: "REGION",
        label: "Region",
        description: "Where the capsule runs",
        value: "eu-west-1",
      },
      {
        key: "REPLICA_COUNT",
        label: "Replicas",
        description: "Written by the autoscaler, so it has no value yet",
      },
    ],
  },
  {
    id: "secrets",
    label: "Secrets",
    tone: "rose",
    variables: [
      {
        key: "API_KEY",
        label: "API key",
        description: "Sent as a bearer token",
        value: "sk-live-9f2c",
        secret: true,
      },
      {
        key: "WEBHOOK_SECRET",
        label: "Webhook secret",
        description: "Never returned by the API",
        secret: true,
      },
    ],
  },
];

const RUNTIME_NAMES = new Set(["PORT"]);

/**
 * One resolver, three outcomes. A name the page knows prints its value; a name only the
 * runtime will answer prints the string the caller chose, in the same neutral ink; a
 * name with nothing behind it prints a dash and goes rose. A `secret` is masked by the
 * component itself, so even the unresolved one shows dots rather than a dash.
 */
function resolveVariable(variable: SmartVariable): SmartVariableResolution {
  if (RUNTIME_NAMES.has(variable.name)) {
    return { state: "runtime", value: "at run time" };
  }
  if (variable.value) {
    return { state: "resolved", value: variable.value };
  }
  return { state: "missing", value: "" };
}

export default function SecretsAndMissing() {
  return (
    <div className="flex w-full justify-center">
      <VariablePicker
        groups={GROUPS}
        resolve={resolveVariable}
        onSelect={() => {}}
      />
    </div>
  );
}
