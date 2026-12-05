import type { AiRobotVariant } from "./AiRobot";

/** Maestro coordinates a small network above its face. */
export function Maestro({ variant, maskId }: { variant: AiRobotVariant; maskId: string }) {
  return <>
    {variant === "solid" && <defs>
      <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="32" height="32">
        <rect width="32" height="32" fill="white" />
        <g className="cj-ai-robot-eyes" fill="black"><circle cx="12" cy="17" r="1.4" /><circle cx="20" cy="17" r="1.4" /></g>
        <rect x="11" y="21.2" width="10" height="3.6" rx="1.8" fill="black" />
      </mask>
    </defs>}
    <g transform="translate(2 4.5) scale(.875)" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 4.7v4" />
      <g className="cj-ai-robot-maestro-branches" data-side="left">
        <path d="M8.5 6.4 14.5 3.5" />
        <circle className="cj-ai-robot-maestro-node" cx="7" cy="7.1" r="1.4" />
        <circle className="cj-ai-robot-maestro-signal cj-ai-robot-maestro-left" cx="16" cy="3" r="1" fill="currentColor" stroke="none" aria-hidden="true" />
      </g>
      <g className="cj-ai-robot-maestro-branches" data-side="right">
        <path d="M23.5 6.4 17.5 3.5" />
        <circle className="cj-ai-robot-maestro-node" cx="25" cy="7.1" r="1.4" style={{ animationDelay: "-.8s" }} />
        <circle className="cj-ai-robot-maestro-signal cj-ai-robot-maestro-right" cx="16" cy="3" r="1" fill="currentColor" stroke="none" aria-hidden="true" />
      </g>
      <circle className="cj-ai-robot-maestro-node" cx="16" cy="3" r="1.7" style={{ animationDelay: "-1.6s" }} />
      <g fill="currentColor" stroke="none" aria-hidden="true">
        <circle className="cj-ai-robot-maestro-signal cj-ai-robot-maestro-down" cx="16" cy="3" r="1" />
      </g>
      <path d="M10 9.5h12a4 4 0 0 1 4 4v11a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4v-11a4 4 0 0 1 4-4ZM6 16H3.8v5H6m20-5h2.2v5H26" />
      {variant === "solid" ? <rect x="7.5" y="11" width="17" height="16" rx="2.5" fill="currentColor" stroke="none" mask={`url(#${maskId})`} /> : <>
        <g className="cj-ai-robot-eyes"><circle cx="12" cy="17" r="1.1" /><circle cx="20" cy="17" r="1.1" /></g>
        <rect x="11" y="21.2" width="10" height="3.6" rx="1.8" />
      </>}
      {[13.2, 16, 18.8].map((x, index) => <rect key={x} className="cj-ai-robot-bar" x={x - .45} y="21.9" width=".9" height="2.2" rx=".45" fill="currentColor" stroke="none" style={{ animationDelay: `${index * -.2}s` }} />)}
    </g>
  </>;
}
