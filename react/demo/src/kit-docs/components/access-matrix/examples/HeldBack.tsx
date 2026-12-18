import { AccessMatrix } from "@cjlapao/ui-kit";
import type { AccessMatrixPermission } from "@cjlapao/ui-kit";

const ROLES = ["Owner", "Admin", "Editor", "Commenter", "Viewer", "Automation", "Guest"];
const RESOURCES = ["Documents", "Media"];
const ACTIONS = ["View", "Edit", "Share"];

/** Seven roles, but only three of them are on screen: the limit slices groups, never
 *  resources, so a role is never cut in half — it is either whole above the fold or
 *  whole behind the button. The button's own word for a group is "groups", whatever the
 *  page calls it. */
const PERMISSIONS: AccessMatrixPermission[] = ROLES.flatMap((group) =>
  RESOURCES.flatMap((resource) =>
    ACTIONS.map((action, index) => ({
      group,
      resource,
      action,
      enabled: (ROLES.indexOf(group) + index + RESOURCES.indexOf(resource)) % 3 !== 0,
    })),
  ),
);

export default function HeldBack() {
  return (
    <div className="flex w-full flex-col gap-4">
      <AccessMatrix permissions={PERMISSIONS} limit={3} tone="blue" />
      <AccessMatrix permissions={PERMISSIONS} limit={7} tone="blue" density="compact" />
    </div>
  );
}
