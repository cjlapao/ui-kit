import { AccessMatrix } from "@cjlapao/ui-kit";
import type { AccessMatrixPermission } from "@cjlapao/ui-kit";

const PERMISSIONS: AccessMatrixPermission[] = [
  { group: "Owner", resource: "Billing", action: "View", enabled: true },
  { group: "Owner", resource: "Billing", action: "Edit", enabled: true },
  { group: "Owner", resource: "Members", action: "View", enabled: true },
  { group: "Owner", resource: "Members", action: "Edit", enabled: false },
  { group: "Editor", resource: "Billing", action: "View", enabled: true },
  { group: "Editor", resource: "Billing", action: "Edit", enabled: false },
  { group: "Editor", resource: "Members", action: "View", enabled: false },
  { group: "Editor", resource: "Members", action: "Edit", enabled: false },
];

/** Three treatments, and one empty list. The spinner and the bar are laid over the rows
 *  the grid already has — loading here means a refresh — while the skeleton is the one
 *  treatment that removes them, drawing placeholders shaped like the matrix instead. An
 *  empty list is answered by the component's own line until the page writes its own,
 *  which is a node, not a string, so it can be a whole paragraph with a button in it. */
export default function LoadingAndEmpty() {
  return (
    <div className="flex w-full flex-col gap-4">
      <AccessMatrix permissions={PERMISSIONS} loading loadingMessage="Reading the role directory…" />
      <AccessMatrix permissions={PERMISSIONS} loading loaderType="progress" loaderProgress={40} />
      <AccessMatrix permissions={PERMISSIONS} loading loaderType="skeleton" />
      <AccessMatrix permissions={[]} emptyState="No role has been granted anything yet." />
    </div>
  );
}
