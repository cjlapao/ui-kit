import type { AiRobotVariant } from "./AiRobot";
import { Scout } from "./Scout";

export type SpecialistIdentity = "scout" | "merit";

/** Scout searches; Merit carries a quality mark. */
export function Specialists({ identity, variant, maskId }: { identity: SpecialistIdentity; variant: AiRobotVariant; maskId: string }) {
  if (identity === "scout") return <Scout variant={variant} maskId={maskId} />;
  return <>
    {variant === "solid" && <defs><mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="32" height="32">
      <rect width="32" height="32" fill="white" />
      <g className="cj-ai-robot-eyes" fill="black"><circle cx="12" cy="18" r="1.5" /><circle cx="20" cy="18" r="1.5" /></g>
      <path className="cj-ai-robot-bit-mouth" d="M13 23q3 2 6 0" fill="none" stroke="black" strokeWidth="1.4" strokeLinecap="round" />
    </mask></defs>}
    <g fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 9.7v1.3M11.8 3.4 16 2l4.2 1.4v2.5c0 2-1.4 3.4-4.2 4.5-2.8-1.1-4.2-2.5-4.2-4.5Z" />
      <path className="cj-ai-robot-maestro-node" d="m13.8 6 1.5 1.4 2.9-2.8" />
      <path d="M8 11h16l2 3v11l-4 3H10l-4-3V14Z" />
      {variant === "solid" ? <path fill="currentColor" stroke="none" mask={`url(#${maskId})`} d="M8.8 12.5h14.4l1.3 2v9.8l-3 2.2h-11l-3-2.2v-9.8Z" /> : <>
        <g className="cj-ai-robot-eyes"><circle cx="12" cy="18" r="1.1" /><circle cx="20" cy="18" r="1.1" /></g>
        <path className="cj-ai-robot-bit-mouth" d="M13 23q3 2 6 0" />
      </>}
    </g>
  </>;
}
