import type { AiRobotVariant } from "./AiRobot";
import { Scout } from "./Scout";

export type SpecialistIdentity = "scout" | "merit";

/** Scout investigates and Merit checks quality. */
export function Specialists({ identity, variant, maskId }: { identity: SpecialistIdentity; variant: AiRobotVariant; maskId: string }) {
  if (identity === "scout") return <Scout variant={variant} maskId={maskId} />;
  return <>
    {variant === "solid" && <defs><mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="32" height="32">
      <rect width="32" height="32" fill="white" />
      <rect x="5.7" y="12" width="12.6" height="6.8" rx="2" fill="black" />
      <rect x="7.5" y="21" width="9" height="3.8" rx="1.2" fill="black" />
    </mask></defs>}
    <g fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      <g className="cj-ai-robot-antenna">
        <path d="M12 8V5.4m0-3.6 1.8 1.8L12 5.4l-1.8-1.8Z" />
      </g>
      <path d="M6 8h12l3 3v14l-3 3H6l-3-3V11Z" />
      <path d="M3 15H1v5h2m18-5h2v5h-2" />
      {variant === "solid" ? (
        <path fill="currentColor" stroke="none" mask={`url(#${maskId})`} d="M6.6 9.5h10.8l2.1 2.1v12.8l-2.1 2.1H6.6l-2.1-2.1V11.6Z" />
      ) : <>
        <rect x="5.7" y="12" width="12.6" height="6.8" rx="2" />
        <rect x="7.5" y="21" width="9" height="3.8" rx="1.2" />
      </>}
      <g className="cj-ai-robot-eyes" fill="currentColor" stroke="none">
        <rect x="8.2" y="14.1" width="2" height="2.6" rx=".65" />
        <rect x="13.8" y="14.1" width="2" height="2.6" rx=".65" />
      </g>
      {[9.5, 12, 14.5].map((x, index) => (
        <rect key={x} className="cj-ai-robot-bar" x={x - .45} y="21.7" width=".9" height="2.4" rx=".45" fill="currentColor" stroke="none" style={{ animationDelay: `${index * -.2}s` }} />
      ))}
      <g strokeWidth="1.05">
        <path d="M25 4h-1a1 1 0 0 0-1 1v7.4a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V5a1 1 0 0 0-1-1h-1" />
        <rect x="25" y="2.8" width="4" height="2.4" rx=".65" />
        <path d="M28.7 8h.9m-.9 3h.9" />
        <path className="cj-ai-robot-merit-check" d="m24.5 8 .9.9 1.6-1.7" pathLength="1" />
        <path className="cj-ai-robot-merit-check" d="m24.5 11 .9.9 1.6-1.7" pathLength="1" style={{ animationDelay: ".65s" }} />
      </g>
    </g>
  </>;
}
