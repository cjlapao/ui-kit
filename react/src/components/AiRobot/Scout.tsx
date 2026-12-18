import type { AiRobotVariant } from "./AiRobot";

/** Scout has a floating magnifying glass beside its antenna. */
export function Scout({ variant, maskId }: { variant: AiRobotVariant; maskId: string }) {
  return <>
    {variant === "solid" && <defs><mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="32" height="32">
      <rect width="32" height="32" fill="white" />
      <g className="cj-ai-robot-eyes" fill="black"><circle cx="10.5" cy="16" r="1.4" /><circle cx="17.5" cy="16" r="1.4" /></g>
      <rect x="10" y="20.5" width="8" height="3.5" rx="1.75" fill="black" />
    </mask></defs>}
    <g fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      <g className="cj-ai-robot-antenna"><path d="M14 8V4.8" /><circle cx="14" cy="3.3" r="1.5" /></g>
      <path d="M9 8h10a4 4 0 0 1 4 4v12a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4V12a4 4 0 0 1 4-4Z" />
      <path d="M5 15H3v5h2M23 15h2v5h-2" />
      {variant === "solid" ? <rect x="6.5" y="9.5" width="15" height="17" rx="2.5" fill="currentColor" stroke="none" mask={`url(#${maskId})`} /> : <>
        <g className="cj-ai-robot-eyes"><circle cx="10.5" cy="16" r="1.1" /><circle cx="17.5" cy="16" r="1.1" /></g>
        <rect x="10" y="20.5" width="8" height="3.5" rx="1.75" />
      </>}
      {[12, 14, 16].map((x, index) => <rect key={x} className="cj-ai-robot-bar" x={x - .4} y="21.1" width=".8" height="2.3" rx=".4" fill="currentColor" stroke="none" style={{ animationDelay: `${index * -.2}s` }} />)}
      <g className="cj-ai-robot-scout-lens">
        <circle cx="27" cy="5.5" r="2.75" />
        <path d="m29 7.5 1.6 1.6M25.8 5.5A1.2 1.2 0 0 1 27 4.3" />
      </g>
    </g>
  </>;
}
