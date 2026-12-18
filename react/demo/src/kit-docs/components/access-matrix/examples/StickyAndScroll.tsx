import { AccessMatrix } from "@cjlapao/ui-kit";
import type { AccessMatrixPermission } from "@cjlapao/ui-kit";

const ROLES = ["Owner", "Admin", "Editor", "Commenter", "Viewer", "Automation"];
const RESOURCES = ["Documents", "Media", "Comments"];
const ACTIONS = ["View", "Edit", "Delete"];

const PERMISSIONS: AccessMatrixPermission[] = ROLES.flatMap((group) =>
  RESOURCES.flatMap((resource) =>
    ACTIONS.map((action, index) => ({
      group,
      resource,
      action,
      enabled: (ROLES.indexOf(group) * 3 + RESOURCES.indexOf(resource) + index) % 4 !== 0,
    })),
  ),
);

/** Two ways the pinned Resource column behaves. The first fills it with the table's own
 *  opaque paint, so the action columns slide beneath it; the second asks for a
 *  transparent fill, which lets a tinted card show through the column while it scrolls —
 *  at the price of the rows sliding visibly under the names. Group rows keep their own
 *  tone either way. fullHeight is what makes the body scroll at all: the wrapper owns
 *  the height, the header stays put and the resources move. */
export default function StickyAndScroll() {
  return (
    <div className="flex w-full flex-col gap-4">
      <div className="h-64 rounded-lg bg-sky-100 p-2 dark:bg-slate-800">
        <AccessMatrix permissions={PERMISSIONS} fullHeight stickyBackground="bg-transparent" />
      </div>
      <div className="h-64">
        <AccessMatrix permissions={PERMISSIONS} fullHeight />
      </div>
    </div>
  );
}
