import { SmartValue, resolveSmartValue } from "@cjlapao/ui-kit";
import type { SmartVariableGroup, SmartVariableResolver } from "@cjlapao/ui-kit";

const GROUPS: SmartVariableGroup[] = [
  {
    id: "app",
    label: "Environment",
    tone: "violet",
    variables: [
      { key: "REGION", value: "eu-west-1" },
      { key: "REPLICA", value: "2" },
    ],
  },
];

const VALUE = "{{env::app::REGION}} runs {{var::app::REPLICA}} replicas of {{var::app::HOST}}";

/**
 * The page knows something the kit does not: which host this deployment is on.
 *
 * `resolve` is where that belongs. Below, the same string with the same group,
 * once left to the kit's default resolver — which reports a declared value, then
 * a default, then missing, and invents nothing — and once answered by the page,
 * where `HOST` has a real name and `REPLICA` has the count the app actually
 * started with. The kit's own default answers only from the group, so the second
 * copy is the only one that can be believed in production.
 *
 * `resolveSmartValue` is the same walk over the same split, for the counters
 * beside a field: it returns the joined text and the tokens that came back
 * missing, which is how a page says "one variable could not be resolved" without
 * rendering a badge twice.
 */
export default function Resolver() {
  const resolve: SmartVariableResolver = (variable) => {
    if (variable.name === "HOST") return { value: "fra-1.internal", state: "resolved" };
    if (variable.name === "REPLICA") return { value: "4", state: "runtime" };
    return { value: "", state: "missing" };
  };

  const { text, missing } = resolveSmartValue(VALUE, resolve);

  return (
    <div className="flex flex-col gap-4 text-sm">
      <div>
        <p className="mb-1 text-xs uppercase tracking-wide text-neutral-500">
          The group, and nothing else
        </p>
        <SmartValue value={VALUE} groups={GROUPS} />
      </div>
      <div>
        <p className="mb-1 text-xs uppercase tracking-wide text-neutral-500">
          The page answers
        </p>
        <SmartValue value={VALUE} groups={GROUPS} resolve={resolve} defaultViewMode="value" />
      </div>
      <p className="text-xs leading-5 text-neutral-500">
        Resolved to <span className="font-mono">{text}</span> — {missing.length} token
        {missing.length === 1 ? "" : "s"} came back missing, which is the sentence the
        counter beside a field would print.
      </p>
    </div>
  );
}
