import { AccessMatrix } from "@cjlapao/ui-kit";
import type { AccessMatrixPermission } from "@cjlapao/ui-kit";

const PERMISSIONS: AccessMatrixPermission[] = [
  { group: "Platform", resource: "Environments", action: "View", enabled: true },
  { group: "Platform", resource: "Environments", action: "Deploy", enabled: true },
  { group: "Platform", resource: "Secrets", action: "View", enabled: false },
  { group: "Platform", resource: "Secrets", action: "Deploy", enabled: false },
  { group: "Release", resource: "Environments", action: "View", enabled: true },
  { group: "Release", resource: "Environments", action: "Deploy", enabled: false },
  { group: "Release", resource: "Secrets", action: "View", enabled: true },
  { group: "Release", resource: "Secrets", action: "Deploy", enabled: false },
];

/** The container is the shared panel surface, so the variants a Panel takes are the
 *  variants a matrix takes; the table underneath publishes the one it was given as its
 *  section's own data-variant. Tone is a second, independent dial: it tints the header
 *  band, the zebra, the group rows, the counts and the check marks together, while
 *  density and corner stay orthogonal to both. */
export default function Surfaces() {
  return (
    <div className="flex w-full flex-col gap-4">
      <AccessMatrix permissions={PERMISSIONS} tone="amber" />
      <AccessMatrix permissions={PERMISSIONS} variant="tonal" tone="violet" bordered striped />
      <AccessMatrix
        permissions={PERMISSIONS}
        variant="glass"
        tone="teal"
        density="compact"
        corner="rounded-xl"
        hoverable
        noBorders
      />
    </div>
  );
}
