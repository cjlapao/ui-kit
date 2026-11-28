import { AccessMatrix } from "@cjlapao/ui-kit";
import type { AccessMatrixPermission } from "@cjlapao/ui-kit";

/** One flat list is the whole API. A row per (group, resource, action) triple: the
 *  folds, the resource rows and one centred column per action are all derived from the
 *  order this list mentions them in, so the page decides the layout by what it lists. */
const PERMISSIONS: AccessMatrixPermission[] = [
  { group: "Owner", resource: "Billing", action: "View", enabled: true },
  { group: "Owner", resource: "Billing", action: "Edit", enabled: true },
  { group: "Owner", resource: "Billing", action: "Delete", enabled: true },
  { group: "Owner", resource: "Members", action: "View", enabled: true },
  { group: "Owner", resource: "Members", action: "Edit", enabled: true },
  { group: "Owner", resource: "Members", action: "Delete", enabled: false },

  { group: "Editor", resource: "Billing", action: "View", enabled: true },
  { group: "Editor", resource: "Billing", action: "Edit", enabled: false },
  { group: "Editor", resource: "Billing", action: "Delete", enabled: false },
  { group: "Editor", resource: "Members", action: "View", enabled: true },
  { group: "Editor", resource: "Members", action: "Edit", enabled: true },
  { group: "Editor", resource: "Members", action: "Delete", enabled: false },

  { group: "Viewer", resource: "Billing", action: "View", enabled: true },
  { group: "Viewer", resource: "Billing", action: "Edit", enabled: false },
  { group: "Viewer", resource: "Billing", action: "Delete", enabled: false },
  { group: "Viewer", resource: "Members", action: "View", enabled: true },
  { group: "Viewer", resource: "Members", action: "Edit", enabled: false },
  { group: "Viewer", resource: "Members", action: "Delete", enabled: false },
];

export default function Roles() {
  return <AccessMatrix permissions={PERMISSIONS} tone="emerald" />;
}
