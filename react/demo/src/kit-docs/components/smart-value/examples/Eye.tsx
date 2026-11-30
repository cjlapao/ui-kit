import { SmartValue } from "@cjlapao/ui-kit";
import type { SmartVariableGroup } from "@cjlapao/ui-kit";

const GROUPS: SmartVariableGroup[] = [
  {
    id: "app",
    label: "Environment",
    tone: "violet",
    variables: [
      { key: "REGION", value: "eu-west-1" },
      { key: "TOKEN", value: "s3cr3t", secret: true },
    ],
  },
];

const VALUE = "deploy {{env::app::REGION}} with {{var::app::TOKEN}}";

/**
 * The same string twice, because the only control in a `SmartValue` is the eye,
 * and the eye is the part that is easy to lose.
 *
 * The first copy keeps the kit's own reveal: the button sits at `opacity-0`
 * until the row is hovered or focused, which is what you want in a dense table
 * and what you do not want in a screenshot. The second passes
 * `alwaysShowToggle`. Both name the button — "Show values" while the tokens are
 * showing, "Show tokens" once the values are — so the control is announced even
 * while it is invisible.
 *
 * The secret resolves and is masked anyway: `secret` on the definition is a
 * display decision, not a claim that the value is unknown.
 */
export default function Eye() {
  return (
    <div className="flex flex-col gap-5 text-sm">
      <div>
        <p className="mb-1 text-xs uppercase tracking-wide text-neutral-500">
          Waiting for a pointer
        </p>
        <SmartValue value={VALUE} groups={GROUPS} />
      </div>
      <div>
        <p className="mb-1 text-xs uppercase tracking-wide text-neutral-500">
          Always there
        </p>
        <SmartValue value={VALUE} groups={GROUPS} alwaysShowToggle tone="violet" />
      </div>
    </div>
  );
}
