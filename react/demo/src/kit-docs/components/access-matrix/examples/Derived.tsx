import { AccessMatrix } from "@cjlapao/ui-kit";
import type { AccessMatrixPermission } from "@cjlapao/ui-kit";

/** The list need not be tidy. One resource under two roles is two rows, an action only
 *  one role mentions is still a full column, and a triple nobody ever wrote down is a
 *  dash rather than a missing cell — the grid is the cross product of whatever the list
 *  happens to mention, in the order it mentions it. */
const PERMISSIONS: AccessMatrixPermission[] = [
  { group: "Billing", resource: "Invoices", action: "View", enabled: true },
  { group: "Billing", resource: "Invoices", action: "Refund", enabled: true },
  { group: "Billing", resource: "Plans", action: "View", enabled: true },
  { group: "Billing", resource: "Plans", action: "Refund", enabled: false },

  // The same resource again, under another role: its own row, its own cells.
  { group: "Support", resource: "Invoices", action: "View", enabled: true },
  { group: "Support", resource: "Invoices", action: "Refund", enabled: false },
  // An action no other role mentions, which still earns itself a column.
  { group: "Support", resource: "Invoices", action: "Escalate", enabled: true },

  { group: "Auditor", resource: "Invoices", action: "View", enabled: true },
  { group: "Auditor", resource: "Invoices", action: "Export", enabled: true },
];

export default function Derived() {
  return <AccessMatrix permissions={PERMISSIONS} tone="slate" />;
}
